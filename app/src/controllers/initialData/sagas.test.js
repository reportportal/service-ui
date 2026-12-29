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
import { call, put, take } from 'redux-saga/effects';
import { fetchSuccessAction, fetchErrorAction } from 'controllers/fetch';
import { fetchAppInfoAndWait } from 'controllers/appInfo';
import { APP_INFO_NAMESPACE, FETCH_APP_INFO } from 'controllers/appInfo/constants';
import { FETCH_USER, FETCH_USER_SUCCESS, FETCH_USER_ERROR } from 'controllers/user/constants';
import { fetchUserErrorAction } from 'controllers/user/actionCreators';
import { AUTH_SUCCESS, SET_TOKEN } from 'controllers/auth/constants';
import { resetTokenAction } from 'controllers/auth';
import { getStorageItem } from 'common/utils';
import { ERROR_UNAUTHORIZED } from 'common/utils/fetch';
import { setInitialDataReadyAction, setServiceAvailabilityAction } from './actionCreators';
import { fetchInitialData } from './sagas';
import { SET_INITIAL_DATA_READY, SET_SERVICE_AVAILABILITY } from './constants';

jest.mock('routes/routesMap', () => ({
  __esModule: true,
  default: {},
  getRedirectRoute: jest.fn(),
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  getStorageItem: jest.fn(() => null),
}));

// Emulates the sagas and the server the initial data flow talks to: the fetch sagas are not running here.
const run = async ({
  storedToken = null,
  userFetchFails = false,
  appInfoFails = false,
  fullAppInfoFails = false,
} = {}) => {
  getStorageItem.mockReturnValue(storedToken);
  const dispatched = [];
  const listeners = [];
  let appInfoRequests = 0;
  const emit = (action) =>
    Promise.resolve().then(() => listeners.forEach((listener) => listener(action)));

  await runSaga(
    {
      subscribe: (listener) => {
        listeners.push(listener);
        return () => {};
      },
      dispatch: (action) => {
        dispatched.push(action);
        if (action.type === FETCH_APP_INFO) {
          appInfoRequests += 1;
          const fails = appInfoFails || (fullAppInfoFails && appInfoRequests > 1);
          emit(
            fails
              ? fetchErrorAction(APP_INFO_NAMESPACE, new Error('down'), true)
              : fetchSuccessAction(APP_INFO_NAMESPACE, {}),
          );
        }
        if (action.type === FETCH_USER) {
          emit(
            userFetchFails
              ? { type: FETCH_USER_ERROR, error: true, payload: ERROR_UNAUTHORIZED }
              : { type: FETCH_USER_SUCCESS, payload: {} },
          );
        }
      },
      getState: () => ({}),
    },
    fetchInitialData,
  ).done;

  return dispatched;
};

const typesOf = (actions) => actions.map(({ type }) => type);

describe('initialData/sagas fetchInitialData', () => {
  test('loads info again once a restored session is authorized, before the data is ready', async () => {
    const types = typesOf(await run());

    const infoFetches = types.reduce(
      (indexes, type, index) => (type === FETCH_APP_INFO ? [...indexes, index] : indexes),
      [],
    );
    expect(infoFetches).toHaveLength(2);
    expect(infoFetches[1]).toBeGreaterThan(types.indexOf(AUTH_SUCCESS));
    expect(types.indexOf(SET_INITIAL_DATA_READY)).toBeGreaterThan(infoFetches[1]);
  });

  test('shows the unavailable screen when the full info of a restored session fails to load', async () => {
    const actions = await run({ fullAppInfoFails: true });
    const types = typesOf(actions);
    const unavailable = actions.filter(
      ({ type, payload }) => type === SET_SERVICE_AVAILABILITY && payload.apiUnavailable,
    );

    expect(types.filter((type) => type === FETCH_APP_INFO)).toHaveLength(2);
    expect(unavailable).toHaveLength(1);
    expect(actions.indexOf(unavailable[0])).toBeLessThan(types.indexOf(SET_INITIAL_DATA_READY));
  });

  test('does not report the service unavailable when the full info loads', async () => {
    const actions = await run();

    expect(
      actions.filter(({ type, payload }) => type === SET_SERVICE_AVAILABILITY && payload.apiUnavailable),
    ).toHaveLength(0);
  });

  test('loads info once when there is no valid session', async () => {
    const types = typesOf(await run({ userFetchFails: true }));

    expect(types.filter((type) => type === FETCH_APP_INFO)).toHaveLength(1);
    expect(types).not.toContain(AUTH_SUCCESS);
    expect(types[types.length - 1]).toBe(SET_INITIAL_DATA_READY);
  });

  test('stops after the first info request when the API is not available', async () => {
    const types = typesOf(await run({ appInfoFails: true }));

    expect(types.filter((type) => type === FETCH_APP_INFO)).toHaveLength(1);
    expect(types).not.toContain(FETCH_USER);
    expect(types[types.length - 1]).toBe(SET_INITIAL_DATA_READY);
  });
});

describe('fetchInitialData with a stored token', () => {
  const storedToken = { type: 'bearer', value: 'token' };

  test('requests the user together with the anonymous info', async () => {
    const types = typesOf(await run({ storedToken }));

    expect(types.indexOf(FETCH_USER)).toBeGreaterThan(types.indexOf(SET_TOKEN));
    expect(types.indexOf(FETCH_USER)).toBeLessThan(types.indexOf(FETCH_APP_INFO));
    expect(types.filter((type) => type === FETCH_USER)).toHaveLength(1);
    expect(types.lastIndexOf(FETCH_APP_INFO)).toBeGreaterThan(types.indexOf(AUTH_SUCCESS));
    expect(types[types.length - 1]).toBe(SET_INITIAL_DATA_READY);
  });

  test('resets a stale token after the anonymous info is loaded', async () => {
    const types = typesOf(await run({ storedToken, userFetchFails: true }));

    expect(types.filter((type) => type === FETCH_APP_INFO)).toHaveLength(1);
    expect(types.filter((type) => type === SET_TOKEN)).toHaveLength(2);
    expect(types).not.toContain(AUTH_SUCCESS);
    expect(types[types.length - 1]).toBe(SET_INITIAL_DATA_READY);
  });

  test('does not open a session when the API is not available', async () => {
    const types = typesOf(await run({ storedToken, appInfoFails: true }));

    expect(types).not.toContain(AUTH_SUCCESS);
    expect(types[types.length - 1]).toBe(SET_INITIAL_DATA_READY);
  });
});

const advanceToUserResult = () => {
  getStorageItem.mockReturnValue(null);
  const gen = fetchInitialData();
  // setToken, availability, anonymous app info
  gen.next();
  gen.next();
  expect(gen.next().value).toEqual(call(fetchAppInfoAndWait));
  // appInfo success -> fetchUserAction
  gen.next({});
  // -> take user result
  expect(gen.next().value).toEqual(take([FETCH_USER_SUCCESS, FETCH_USER_ERROR]));
  return gen;
};

describe('fetchInitialData token handling', () => {
  it('resets the token when the user request is unauthorized', () => {
    const gen = advanceToUserResult();

    expect(gen.next({ error: true, payload: ERROR_UNAUTHORIZED }).value).toEqual(
      put(resetTokenAction()),
    );
  });

  it.each([
    ['access is denied', { status: 403 }],
    ['access is denied by ErrorRS', { errorCode: 4003 }],
    ['the user no longer exists', { errorCode: 4046 }],
  ])('resets the token when %s', (_, error) => {
    const gen = advanceToUserResult();

    expect(gen.next(fetchUserErrorAction({ message: 'x', ...error })).value).toEqual(
      put(resetTokenAction()),
    );
  });

  it('keeps the token on a not found answer that is not about the user', () => {
    const gen = advanceToUserResult();

    expect(gen.next(fetchUserErrorAction({ message: 'x', status: 404 })).value).toEqual(
      put(setServiceAvailabilityAction({ checked: true, apiUnavailable: true })),
    );
  });

  it('keeps the token and reports the service unavailable on other errors', () => {
    const gen = advanceToUserResult();
    const effects = [];
    let step = gen.next({ error: true, payload: 'Bad gateway' });
    while (!step.done) {
      effects.push(step.value);
      step = gen.next();
    }

    expect(effects).toContainEqual(
      put(setServiceAvailabilityAction({ checked: true, apiUnavailable: true })),
    );
    expect(effects).not.toContainEqual(put(resetTokenAction()));
    expect(effects).toContainEqual(put(setInitialDataReadyAction()));
  });
});
