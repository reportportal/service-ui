/*
 * Copyright 2019 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { all, call, put, select, takeEvery, take } from 'redux-saga/effects';
import { abortPendingRequests, fetch, updateToken } from 'common/utils/fetch';
import {
  getStorageItem,
  getSessionItem,
  removeSessionItem,
  removeStorageItem,
  setStorageItem,
  updateStorageItem,
} from 'common/utils/storageUtils';
import { clearUserTicketsCache } from 'common/utils/ticketsCache';
import { clearImageCache } from 'components/main/image/imageBlobCache';
import { URLS } from 'common/urls';
import { APPLICATION_SETTINGS } from 'common/constants/localStorageKeys';
import { showNotification, NOTIFICATION_TYPES } from 'controllers/notification';
import { fetchAppInfoAction, fetchAppInfoAndWait } from 'controllers/appInfo';
import {
  OAUTH_SUCCESS,
  pagePropertiesSelector,
  LOGIN_PAGE,
  ACCOUNT_REMOVED_PAGE,
  NOT_FOUND,
} from 'controllers/pages';
import {
  FETCH_USER_ERROR,
  FETCH_USER_SUCCESS,
  fetchUserAction,
  getUserSettingsFromStorage,
  userIdSelector,
  userInfoSelector,
} from 'controllers/user';
import {
  fetchPluginsAction,
  fetchGlobalIntegrationsAction,
  fetchPublicPluginsAction,
} from 'controllers/plugins';
import { redirect, pathToAction } from 'redux-first-router';
import qs, { stringify } from 'qs';
import routesMap, { getRedirectRoute } from 'routes/routesMap';
import { ACTIVITY_TIMESTAMP } from 'controllers/user/constants';
import {
  authSuccessAction,
  logoutAction,
  resetTokenAction,
  logoutCompleteAction,
  setTokenAction,
  setLastFailedLoginTimeAction,
  setFailedLoginAttemptsAction,
  clearLoginLockoutAction,
  loginSuccessAction,
  setBadCredentialsAction,
  setLoginLoadingAction,
} from './actionCreators';
import {
  hasExpiredLoginLockout,
  isLoginAttemptsExceeded,
  isLoginCredentialFailure,
  isLoginLockoutActive,
  isLoginRedirectLockout,
  isServerLoginLockFailure,
  isValidLoginTokenResponse,
  shouldStartLoginLockout,
} from './loginLockout';
import {
  LOGIN,
  LOGOUT,
  LOGOUT_COMPLETE,
  TOKEN_KEY,
  GRANT_TYPES,
  SET_TOKEN,
  LOGIN_SUCCESS,
  ANONYMOUS_REDIRECT_PATH_STORAGE_KEY,
  GRAFANA_SESSION_REVOKE_TIMEOUT,
  LOGOUT_REQUEST_TIMEOUT,
} from './constants';
import {
  isAuthorizedSelector,
  tokenSelector,
  lastFailedLoginTimeSelector,
  failedLoginAttemptsSelector,
} from './selectors';

const toTokenString = (token) => (token ? `${token.type} ${token.value}` : '');

// The token in localStorage is shared by all tabs: a tab must not wipe a session that another tab
// has stored in the meantime.
const isStoredToken = (tokenString) => toTokenString(getStorageItem(TOKEN_KEY)) === tokenString;

function* logoutOnServer(redirectedPage) {
  if (redirectedPage === ACCOUNT_REMOVED_PAGE) {
    return;
  }

  try {
    yield call(fetch, URLS.logout(), { method: 'POST', timeout: LOGOUT_REQUEST_TIMEOUT });
  } catch {
    // proceed with local logout regardless of API errors
  }
}

// TODO: clear cookie on logout
export function* handleLogout({ payload, meta }) {
  const token = yield select(tokenSelector);
  if (!token) {
    yield put(logoutCompleteAction());
    return;
  }

  // JWT is still in axios.defaults.headers here (resetTokenAction hasn't fired yet).
  fetch(URLS.grafanaSession(), {
    method: 'DELETE',
    timeout: GRAFANA_SESSION_REVOKE_TIMEOUT,
    // must survive abortPendingRequests() below
    keepOnLogout: true,
  }).catch((error) => console.error('Failed to revoke Grafana session on logout', error));

  yield call(logoutOnServer, payload);
  // late responses of the finished session must not repopulate the store
  yield call(abortPendingRequests);
  // cached BTS ticket details belong to the finished session; other users' caches may belong to
  // a session another tab has opened in the meantime
  const userId = yield select(userIdSelector);
  clearUserTicketsCache(userId);
  // the attachment images cached for the logs grid belong to the finished session too
  clearImageCache();
  if (isStoredToken(token)) {
    removeStorageItem(ACTIVITY_TIMESTAMP);
  }
  yield put(resetTokenAction(token));
  if (meta?.silent) {
    yield put(logoutCompleteAction());
    return;
  }
  yield put(
    redirect({
      type: payload || LOGIN_PAGE,
    }),
  );
  // the store is cleared only after leaving the page, otherwise it re-renders with empty data
  yield put(logoutCompleteAction());
  yield put(fetchPublicPluginsAction());
  yield put(fetchAppInfoAction());
  yield put(
    showNotification({
      messageId: 'infoLogout',
      type: NOTIFICATION_TYPES.INFO,
    }),
  );
}

function* watchLogout() {
  while (true) {
    const action = yield take(LOGOUT);
    yield call(handleLogout, action);
  }
}

export function* loginSuccessHandler({ payload }) {
  setStorageItem(ACTIVITY_TIMESTAMP, Date.now());
  yield put(clearLoginLockoutAction());

  yield put(
    setTokenAction({
      type: payload.type,
      value: payload.value,
    }),
  );
  yield put(fetchUserAction());
  const userResult = yield take([FETCH_USER_SUCCESS, FETCH_USER_ERROR]);
  if (userResult.error) {
    yield put(setLoginLoadingAction(false));
    return;
  }

  yield put(fetchPluginsAction());
  yield put(fetchGlobalIntegrationsAction());
  yield put(authSuccessAction());
  // the info loaded on the login page is the anonymous subset; load the full one before redirecting
  yield call(fetchAppInfoAndWait);

  const userId = yield select(userIdSelector);
  const user = yield select(userInfoSelector);
  const anonymousRedirectPath = getSessionItem(ANONYMOUS_REDIRECT_PATH_STORAGE_KEY);
  const userSettings = getUserSettingsFromStorage(userId);
  const redirectPath = anonymousRedirectPath || userSettings.lastPath;
  const redirectAction = redirectPath ? pathToAction(redirectPath, routesMap, qs) : null;

  if (anonymousRedirectPath) {
    removeSessionItem(ANONYMOUS_REDIRECT_PATH_STORAGE_KEY);
  }

  if (redirectAction && redirectAction.type !== NOT_FOUND) {
    yield put(redirect(redirectAction));
  } else {
    // Demo instance specific redirect to be implemented
    const page = getRedirectRoute(user);
    yield put(redirect(page));
  }
}

function* watchLoginSuccess() {
  yield takeEvery(LOGIN_SUCCESS, loginSuccessHandler);
}

function* startServerLoginLockout() {
  const lastFailedLoginTime = Date.now();
  updateStorageItem(APPLICATION_SETTINGS, { lastFailedLoginTime });
  yield put(setLastFailedLoginTimeAction(lastFailedLoginTime));
}

function* registerFailedLoginAttempt(shouldSetBadCredentials = true) {
  const failedAttempts = (yield select(failedLoginAttemptsSelector)) + 1;
  yield put(setFailedLoginAttemptsAction(failedAttempts));

  if (shouldStartLoginLockout(failedAttempts)) {
    const lastFailedLoginTime = Date.now();
    updateStorageItem(APPLICATION_SETTINGS, { lastFailedLoginTime });
    yield put(setLastFailedLoginTimeAction(lastFailedLoginTime));
    return true;
  }

  // Field errors only; lockout counter above is unchanged regardless of this flag.
  if (shouldSetBadCredentials) {
    yield put(setBadCredentialsAction());
  }

  return false;
}

function getLoginErrorMessage(rawError) {
  return String(
    rawError?.message || rawError?.error_description || rawError?.error || 'Unknown error',
  );
}

function* showLoginFailureNotification(errorMessage) {
  yield put(
    showNotification({
      messageId: 'failureDefault',
      type: NOTIFICATION_TYPES.ERROR,
      values: { error: errorMessage },
    }),
  );
}

function* showLoginLockoutNotification() {
  yield put(
    showNotification({
      messageId: 'loginAddressLocked',
      type: NOTIFICATION_TYPES.ERROR,
    }),
  );
}

function* clearExpiredLoginLockoutState() {
  const lastFailedLoginTime = yield select(lastFailedLoginTimeSelector);

  if (hasExpiredLoginLockout(lastFailedLoginTime)) {
    yield put(clearLoginLockoutAction());
  }
}

function* stopLoadingAndActivateLockout() {
  yield put(setLoginLoadingAction(false));
  yield call(startServerLoginLockout);
}

function* submitLoginRequest(payload) {
  return yield call(
    fetch,
    URLS.login(),
    {
      method: 'POST',
      validateStatus: () => true,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      data: stringify({
        grant_type: GRANT_TYPES.PASSWORD,
        username: payload.login,
        password: payload.password,
      }),
    },
    true,
  );
}

function* handleLoginResponse(response, isLastAttempt) {
  if (isLoginRedirectLockout(response) || (isLastAttempt && response.status >= 400 && response.status < 500)) {
    yield call(stopLoadingAndActivateLockout);
    return;
  }

  if (response.status >= 400) {
    throw response.data;
  }

  const result = response.data;

  if (!isValidLoginTokenResponse(result)) {
    yield call(stopLoadingAndActivateLockout);
    return;
  }

  yield put(
    loginSuccessAction({
      type: result.token_type,
      value: result.access_token,
    }),
  );
}

function* handleLoginFailure(rawError, isLastAttempt) {
  yield put(setLoginLoadingAction(false));

  if (isServerLoginLockFailure(rawError) || isLastAttempt) {
    yield call(startServerLoginLockout);
    yield call(showLoginLockoutNotification);
    return;
  }

  if (isLoginCredentialFailure(rawError)) {
    // Any 4003: field errors only (no toaster), same as classic "Bad credentials".
    const isLockedOut = yield call(registerFailedLoginAttempt, true);

    if (isLockedOut) {
      yield call(showLoginLockoutNotification);
    }

    return;
  }

  yield call(showLoginFailureNotification, getLoginErrorMessage(rawError));
}

function* handleLogin({ payload }) {
  yield call(clearExpiredLoginLockoutState);

  const lastFailedLoginTime = yield select(lastFailedLoginTimeSelector);

  if (isLoginLockoutActive(lastFailedLoginTime)) {
    yield put(setLoginLoadingAction(false));
    return;
  }

  const failedAttempts = yield select(failedLoginAttemptsSelector);
  const isLastAttempt = isLoginAttemptsExceeded(failedAttempts);

  try {
    const response = yield call(submitLoginRequest, payload);
    yield call(handleLoginResponse, response, isLastAttempt);
  } catch (rawError) {
    yield call(handleLoginFailure, rawError, isLastAttempt);
  }
}

export function* handleOauthSuccess() {
  const { token: value, token_type: type } = yield select(pagePropertiesSelector);
  const authorized = yield select(isAuthorizedSelector);
  if (authorized) {
    // the OAuth login replaces the session of the currently logged in user: the login that follows
    // redirects and loads the data, so the logout itself stays silent
    yield put(logoutAction(undefined, { silent: true }));
    yield take(LOGOUT_COMPLETE);
  }
  yield put(loginSuccessAction({ value, type }));
}

function* watchOauthSuccess() {
  yield takeEvery(OAUTH_SUCCESS, handleOauthSuccess);
}

function* watchLogin() {
  yield takeEvery(LOGIN, handleLogin);
}

export function* handleSetToken({ payload, meta }) {
  const tokenString = yield select(tokenSelector);
  yield call(updateToken, tokenString);
  if (meta?.revokedToken !== undefined && !isStoredToken(meta.revokedToken)) {
    return;
  }
  yield call(setStorageItem, TOKEN_KEY, payload);
}

function* watchSetToken() {
  yield takeEvery(SET_TOKEN, handleSetToken);
}

export function* authSagas() {
  yield all([
    watchLogin(),
    watchLogout(),
    watchSetToken(),
    watchOauthSuccess(),
    watchLoginSuccess(),
  ]);
}
