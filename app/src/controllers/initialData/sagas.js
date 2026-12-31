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

import { put, takeEvery, take, all, call, fork, join, cancel } from 'redux-saga/effects';
import { fetchAppInfoAndWait } from 'controllers/appInfo';
import { FETCH_USER_ERROR, FETCH_USER_SUCCESS, fetchUserAction } from 'controllers/user';
import {
  DEFAULT_TOKEN,
  resetTokenAction,
  TOKEN_KEY,
  setTokenAction,
  authSuccessAction,
} from 'controllers/auth';
import {
  fetchGlobalIntegrationsAction,
  fetchPluginsAction,
  fetchPublicPluginsAction,
} from 'controllers/plugins';
import { getStorageItem } from 'common/utils';
import { clearLegacyTicketsCache } from 'common/utils/ticketsCache';
import { ERROR_UNAUTHORIZED } from 'common/utils/fetch';
import { ERROR_CODE_ACCESS_DENIED, ERROR_CODE_NOT_FOUND } from 'common/constants/apiErrorCodes';
import { setInitialDataReadyAction, setServiceAvailabilityAction } from './actionCreators';
import { FETCH_INITIAL_DATA } from './constants';

// The stored token cannot open a session: it is expired (401), its user has no access (403,
// ErrorType.ACCESS_DENIED) or no longer exists (ErrorType.USER_NOT_FOUND from GET /users).
// Any other failure (network, 5xx) may be temporary, so the token is kept.
const isTokenUnusable = ({ payload, meta }) =>
  payload === ERROR_UNAUTHORIZED ||
  meta?.status === 403 ||
  meta?.errorCode === ERROR_CODE_ACCESS_DENIED ||
  meta?.errorCode === ERROR_CODE_NOT_FOUND;

function* fetchUserAndWait() {
  yield put(fetchUserAction());
  return yield take([FETCH_USER_SUCCESS, FETCH_USER_ERROR]);
}

export function* fetchInitialData() {
  clearLegacyTicketsCache();
  const storedToken = getStorageItem(TOKEN_KEY);
  yield put(setTokenAction(storedToken || DEFAULT_TOKEN));
  yield put(
    setServiceAvailabilityAction({
      checked: false,
      apiUnavailable: false,
    }),
  );
  // most often the stored token is valid: its user is requested without waiting for the info
  const userRequest = storedToken ? yield fork(fetchUserAndWait) : null;
  // anonymous: the login page needs it even when the restored token turns out to be stale
  const appInfoResult = yield call(fetchAppInfoAndWait);

  if (appInfoResult.error) {
    if (userRequest) {
      yield cancel(userRequest);
    }
    yield put(setInitialDataReadyAction());
    return;
  }

  const userResult = userRequest ? yield join(userRequest) : yield* fetchUserAndWait();
  if (!userResult.error) {
    yield put(authSuccessAction());
    yield put(fetchPluginsAction());
    yield put(fetchGlobalIntegrationsAction());
    // the session is valid: replace the anonymous info with the full one before any signed-in page renders
    const fullAppInfoResult = yield call(fetchAppInfoAndWait);
    if (fullAppInfoResult.error) {
      // signed-in pages must not run on the anonymous subset: show the unavailable screen instead
      yield put(setServiceAvailabilityAction({ checked: true, apiUnavailable: true }));
    }
  } else if (isTokenUnusable(userResult)) {
    yield put(resetTokenAction());
    yield put(fetchPublicPluginsAction());
  } else {
    // the stored token may still be valid: keep it and show the unavailable screen
    yield put(setServiceAvailabilityAction({ checked: true, apiUnavailable: true }));
  }
  yield put(setInitialDataReadyAction());
}

function* watchFetchInitialData() {
  yield takeEvery(FETCH_INITIAL_DATA, fetchInitialData);
}

export function* initialDataSagas() {
  yield all([watchFetchInitialData()]);
}
