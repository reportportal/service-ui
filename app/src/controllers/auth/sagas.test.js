/*
 * Copyright 2026 EPAM Systems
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

import { runSaga } from 'redux-saga';
import { fetch } from 'common/utils/fetch';
import { URLS } from 'common/urls';
import { NOTIFICATION_TYPES } from 'controllers/notification';
import { updatePagePropertiesAction } from 'controllers/pages';
import { fetchSuccessAction } from 'controllers/fetch';
import { APP_INFO_NAMESPACE, FETCH_APP_INFO } from 'controllers/appInfo/constants';
import { FETCH_USER, FETCH_USER_SUCCESS } from 'controllers/user/constants';
import { getRedirectRoute } from 'routes/routesMap';
import { handleConfirmEmail, loginSuccessHandler } from './sagas';
import { logoutAction, confirmEmailAction, loginSuccessAction } from './actionCreators';
import { AUTH_SUCCESS, LOGOUT, LOGOUT_COMPLETE } from './constants';

jest.mock('routes/routesMap', () => ({
  __esModule: true,
  default: {},
  getRedirectRoute: jest.fn(),
}));

jest.mock('common/utils/fetch', () => ({
  fetch: jest.fn(),
  updateToken: jest.fn(),
}));

// the actions dispatched so far by the running saga, for checks made inside a mocked request
const dispatchedRef = { current: [] };

const run = async (authorized, uuid = 'uuid-1') => {
  const dispatched = [];
  dispatchedRef.current = dispatched;
  const listeners = [];
  const io = {
    subscribe: (listener) => {
      listeners.push(listener);
      return () => {};
    },
    dispatch: (action) => {
      dispatched.push(action);
      if (action.type === LOGOUT) {
        // the logout saga is not running here; emulate its completion
        listeners.forEach((listener) => listener({ type: LOGOUT_COMPLETE }));
      }
    },
    getState: () => ({ auth: { authorized } }),
  };

  await runSaga(io, handleConfirmEmail, confirmEmailAction(uuid)).done;

  return dispatched;
};

describe('handleConfirmEmail', () => {
  beforeEach(() => {
    fetch.mockReset();
  });

  test('confirms once, clears the URL parameter and notifies on success', async () => {
    fetch.mockResolvedValue({});

    const dispatched = await run(false);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(URLS.userEmailConfirm(), {
      method: 'POST',
      data: { uuid: 'uuid-1' },
      headers: { Authorization: undefined },
    });
    expect(dispatched).toHaveLength(2);
    expect(dispatched[0]).toEqual(updatePagePropertiesAction({ confirmEmail: undefined }));
    expect(dispatched[1].payload).toMatchObject({
      messageId: 'emailConfirmed',
      type: NOTIFICATION_TYPES.SUCCESS,
    });
  });

  test('shows the server message on error', async () => {
    fetch.mockRejectedValue({ errorCode: 4001, message: 'Link is expired' });

    const dispatched = await run(false);

    expect(dispatched[dispatched.length - 1].payload).toMatchObject({
      message: 'Link is expired',
      type: NOTIFICATION_TYPES.ERROR,
    });
  });

  test('confirms without the token first, then signs an existing session out', async () => {
    let dispatchedBeforeConfirm;
    fetch.mockImplementation(() => {
      dispatchedBeforeConfirm = [...dispatchedRef.current];
      return Promise.resolve({});
    });

    const dispatched = await run(true);

    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][1].headers).toEqual({ Authorization: undefined });
    expect(dispatchedBeforeConfirm).not.toContainEqual(logoutAction());
    expect(dispatched[0]).toEqual(updatePagePropertiesAction({ confirmEmail: undefined }));
    expect(dispatched[1]).toEqual(logoutAction());
    expect(dispatched[2].payload).toMatchObject({
      messageId: 'emailConfirmed',
      type: NOTIFICATION_TYPES.SUCCESS,
    });
  });

  test('keeps an existing session and shows the error when the link is not valid', async () => {
    fetch.mockRejectedValue({ errorCode: 4001, message: 'Link is expired' });

    const dispatched = await run(true);

    expect(dispatched).not.toContainEqual(logoutAction());
    expect(dispatched[dispatched.length - 1].payload).toMatchObject({
      message: 'Link is expired',
      type: NOTIFICATION_TYPES.ERROR,
    });
  });

  test('shows the generic error message, not the raw text, when the request fails on the network', async () => {
    const networkError = new Error('Network Error');
    networkError.name = 'AxiosError';
    fetch.mockRejectedValue(networkError);

    const dispatched = await run(true);

    expect(dispatched).not.toContainEqual(logoutAction());
    const { payload } = dispatched[dispatched.length - 1];
    expect(payload).toMatchObject({
      messageId: 'errorOccurredTryAgain',
      type: NOTIFICATION_TYPES.ERROR,
    });
    expect(payload.message).toBe('');
    expect(JSON.stringify(payload)).not.toContain('Network Error');
  });

  test('does nothing without a uuid', async () => {
    const dispatched = await run(false, '');

    expect(dispatched).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('loginSuccessHandler', () => {
  const REDIRECT_PAGE = 'TEST_REDIRECT_PAGE';

  test('loads the full info after sign-in and before leaving the login page', async () => {
    getRedirectRoute.mockReturnValue({ type: REDIRECT_PAGE });
    const dispatched = [];
    const listeners = [];
    const emit = (action) =>
      Promise.resolve().then(() => listeners.forEach((listener) => listener(action)));

    await runSaga(
      {
        subscribe: (listener) => {
          listeners.push(listener);
          return () => {};
        },
        dispatch: (action) => {
          dispatched.push(action.type);
          if (action.type === FETCH_USER) {
            emit({ type: FETCH_USER_SUCCESS, payload: {} });
          }
          if (action.type === FETCH_APP_INFO) {
            emit(fetchSuccessAction(APP_INFO_NAMESPACE, {}));
          }
        },
        getState: () => ({ user: { info: { userId: 'user' } } }),
      },
      loginSuccessHandler,
      loginSuccessAction({ type: 'Bearer', value: 'token' }),
    ).done;

    const authSuccessIndex = dispatched.indexOf(AUTH_SUCCESS);
    const appInfoIndex = dispatched.indexOf(FETCH_APP_INFO);
    expect(authSuccessIndex).toBeGreaterThan(-1);
    expect(appInfoIndex).toBeGreaterThan(authSuccessIndex);
    expect(dispatched.indexOf(REDIRECT_PAGE)).toBeGreaterThan(appInfoIndex);
  });
});
