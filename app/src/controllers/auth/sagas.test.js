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
import { fetchSuccessAction } from 'controllers/fetch';
import { APP_INFO_NAMESPACE, FETCH_APP_INFO } from 'controllers/appInfo/constants';
import { FETCH_USER, FETCH_USER_SUCCESS } from 'controllers/user/constants';
import { getRedirectRoute } from 'routes/routesMap';
import { loginSuccessHandler } from './sagas';
import { loginSuccessAction } from './actionCreators';
import { AUTH_SUCCESS } from './constants';

jest.mock('routes/routesMap', () => ({
  __esModule: true,
  default: {},
  getRedirectRoute: jest.fn(),
}));

jest.mock('common/utils/fetch', () => ({
  fetch: jest.fn(),
  updateToken: jest.fn(),
}));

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
