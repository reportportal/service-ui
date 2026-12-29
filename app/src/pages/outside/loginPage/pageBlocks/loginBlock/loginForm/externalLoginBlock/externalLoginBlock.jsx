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

import { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames/bind';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import { redirect } from 'redux-first-router';
import { FormattedMessage, defineMessages } from 'react-intl';
import { useTracking } from 'react-tracking';
import { Button } from '@reportportal/ui-kit';
import { LOGIN_PAGE } from 'controllers/pages';
import { LOGIN_PAGE_EVENTS } from 'components/main/analytics/events/ga4Events/loginPageEvents';
import { LoadingSubmitButton } from 'components/loadingSubmitButton';
import {
  getSoleAuthProviderProductName,
  isSoleLdapAuth,
  shouldTrackLoginButtonClick,
  startSsoAuthFlow,
} from 'pages/outside/common/utils';
import styles from './externalLoginBlock.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  loginWithSso: {
    id: 'ExternalLoginBlock.loginWithSso',
    defaultMessage: 'Login with SSO',
  },
  loginWithProvider: {
    id: 'ExternalLoginBlock.loginWithProvider',
    defaultMessage: 'Login with {provider}',
  },
});

export const ExternalLoginBlock = ({ externalAuth = {}, inline = false }) => {
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const [authInProgress, setAuthInProgress] = useState(false);
  const clearAuthTimeoutRef = useRef(() => {});

  useEffect(() => () => clearAuthTimeoutRef.current(), []);

  useEffect(() => {
    const handlePageShow = (event) => {
      if (event.persisted) {
        clearAuthTimeoutRef.current();
        clearAuthTimeoutRef.current = () => {};
        setAuthInProgress(false);
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, []);

  const startAuthFlow = useCallback(
    (val, authType) => {
      clearAuthTimeoutRef.current();
      clearAuthTimeoutRef.current = startSsoAuthFlow({
        dispatch,
        authType,
        val,
        onExternalRedirect: () => setAuthInProgress(true),
        onError: () => setAuthInProgress(false),
      });
    },
    [dispatch],
  );

  const handleSsoClick = useCallback(() => {
    if (authInProgress) {
      return;
    }

    const authTypes = Object.keys(externalAuth);

    if (authTypes.length > 1) {
      dispatch(redirect({ type: LOGIN_PAGE, payload: { query: { selectSso: 'true' } } }));
      return;
    }

    const [authType] = authTypes;
    const val = externalAuth[authType];

    if (!val) {
      return;
    }

    if (shouldTrackLoginButtonClick(authType, val)) {
      trackEvent(LOGIN_PAGE_EVENTS.clickOnLoginButton(authType));
    }

    startAuthFlow(val, authType);
  }, [authInProgress, dispatch, externalAuth, startAuthFlow, trackEvent]);

  if (Object.keys(externalAuth).length === 0 || isSoleLdapAuth(externalAuth)) {
    return null;
  }

  const provider = getSoleAuthProviderProductName(externalAuth);

  return (
    <div className={cx('external-login-block', { inline })}>
      <Button
        variant="ghost"
        disabled={authInProgress}
        onClick={handleSsoClick}
      >
        <LoadingSubmitButton isLoading={authInProgress} loaderColor="topaz">
          {provider ? (
            <FormattedMessage {...messages.loginWithProvider} values={{ provider }} />
          ) : (
            <FormattedMessage {...messages.loginWithSso} />
          )}
        </LoadingSubmitButton>
      </Button>
    </div>
  );
};

ExternalLoginBlock.propTypes = {
  externalAuth: PropTypes.object,
  inline: PropTypes.bool,
};
