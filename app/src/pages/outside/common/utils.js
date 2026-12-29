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

import {
  AUTH_PROVIDER_LABELS,
  AUTH_PROVIDER_PRODUCT_NAMES,
  LDAP,
} from 'common/constants/pluginNames';
import { API_PATH } from 'common/urls';
import { redirect } from 'redux-first-router';
import { LOGIN_PAGE } from 'controllers/pages';

export const isLdapAuthType = (authType) => authType?.toLowerCase() === LDAP;

export const getAuthProviderLabel = (authType = '') =>
  AUTH_PROVIDER_LABELS[authType.toLowerCase()] ??
  authType.replace(/^plugin-auth-/i, '').toUpperCase();

// The API keys providers either by plugin id (plugin-auth-github) or by OAuth provider name (github)
export const getSoleAuthProviderProductName = (externalAuth = {}) => {
  const authTypes = Object.keys(externalAuth);

  if (authTypes.length !== 1) {
    return null;
  }

  const authType = authTypes[0].toLowerCase();

  return (
    AUTH_PROVIDER_PRODUCT_NAMES[authType] ??
    AUTH_PROVIDER_PRODUCT_NAMES[`plugin-auth-${authType}`] ??
    null
  );
};

export const isSoleLdapAuth = (externalAuth = {}) => {
  const authTypes = Object.keys(externalAuth);
  return authTypes.length === 1 && isLdapAuthType(authTypes[0]);
};

export const hasMultipleAuthProviders = (val) =>
  Boolean(val?.providers && Object.keys(val.providers).length > 1);

export const shouldTrackLoginButtonClick = (authType, val) =>
  !isLdapAuthType(authType) && !hasMultipleAuthProviders(val);

export const normalizePathWithPrefix = (path) => {
  if (path.indexOf(API_PATH) === -1) {
    return `${API_PATH}${path}`;
  }
  return path;
};

export const setWindowLocationToNewPath = (path) => {
  window.location = path;
};

const SSO_AUTH_REDIRECT_RESET_MS = 5000;

export const startSsoAuthFlow = ({ dispatch, authType, val, onExternalRedirect, onError }) => {
  const noop = () => {};

  if (!val) {
    onError?.();
    return noop;
  }

  if (isLdapAuthType(authType)) {
    dispatch(redirect({ type: LOGIN_PAGE, payload: { query: { ldapLogin: 'true' } } }));
    return noop;
  }

  if (hasMultipleAuthProviders(val)) {
    dispatch(redirect({ type: LOGIN_PAGE, payload: { query: { multipleAuth: authType } } }));
    return noop;
  }

  const path = val.path || (val.providers && Object.values(val.providers)[0]);

  if (!path) {
    onError?.();
    return noop;
  }

  try {
    onExternalRedirect?.();
    setWindowLocationToNewPath(normalizePathWithPrefix(path));

    if (!onError) {
      return noop;
    }

    const timeoutId = window.setTimeout(onError, SSO_AUTH_REDIRECT_RESET_MS);

    return () => window.clearTimeout(timeoutId);
  } catch {
    onError?.();
    return noop;
  }
};
