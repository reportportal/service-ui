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
import { fetch } from 'common/utils';
import { PAGE_KEY, SIZE_KEY } from 'controllers/pagination';
import { ALL, NEXT, PREVIOUS } from 'controllers/log/constants';
import { fetchNestedStep } from './sagas';
import { nestedStepsReducer } from './reducer';
import { FETCH_NESTED_STEP_SUCCESS, MAX_PAGE_SIZE } from './constants';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));

jest.mock('../sagaUtils', () => ({
  // eslint-disable-next-line require-yield
  *collectLogPayload() {
    return { projectKey: 'p', query: {}, filterLevel: 'trace' };
  },
}));

describe('controllers/log/nestedSteps/sagas fetchNestedStep', () => {
  const page = (number) => ({
    content: [{ id: number * 10 }],
    page: { number, size: 1, totalElements: 5, totalPages: 5 },
  });

  const createStore = (step) => {
    let state = { log: { nestedSteps: { 3: step } } };
    const actions = [];
    return {
      actions,
      getState: () => state,
      dispatch: (action) => {
        actions.push(action);
        state = { log: { nestedSteps: nestedStepsReducer(state.log.nestedSteps, action) } };
      },
    };
  };

  const deferredFetches = () => {
    const pending = [];
    fetch.mockImplementation(
      (url, { params }) =>
        new Promise((resolve) => {
          pending.push({ params, resolve });
        }),
    );
    return pending;
  };

  const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

  afterEach(() => {
    fetch.mockReset();
  });

  test('loads the whole step in bounded pages and concatenates them', async () => {
    const pending = deferredFetches();
    const store = createStore({ content: [], page: {} });

    const load = runSaga(store, fetchNestedStep, { payload: { id: 3, loadDirection: ALL } }).done;
    await flush();
    expect(pending[0].params).toEqual({ [PAGE_KEY]: 1, [SIZE_KEY]: MAX_PAGE_SIZE });

    pending[0].resolve({
      content: [{ id: 1 }],
      page: { number: 1, totalPages: 2, totalElements: 2 },
    });
    await flush();
    expect(pending[1].params).toEqual({ [PAGE_KEY]: 2, [SIZE_KEY]: MAX_PAGE_SIZE });

    pending[1].resolve({
      content: [{ id: 2 }],
      page: { number: 2, totalPages: 2, totalElements: 2 },
    });
    await load;

    const success = store.actions.find(({ type }) => type === FETCH_NESTED_STEP_SUCCESS);
    expect(success.payload.content).toEqual([{ id: 1 }, { id: 2 }]);
    expect(success.payload.page).toMatchObject({ firstNumber: 1, loaded: 2 });
  });

  test('a second load starts after the first one is stored and keeps its page', async () => {
    const pending = deferredFetches();
    const store = createStore({
      content: [{ id: 30 }],
      page: { number: 3, firstNumber: 3, totalPages: 5 },
    });

    const previous = runSaga(store, fetchNestedStep, {
      payload: { id: 3, loadDirection: PREVIOUS },
    }).done;
    const next = runSaga(store, fetchNestedStep, {
      payload: { id: 3, loadDirection: NEXT },
    }).done;
    await flush();

    // only the first load is requested while it is pending
    expect(pending.map(({ params }) => params[PAGE_KEY])).toEqual([2]);

    pending[0].resolve(page(2));
    await flush();
    expect(pending.map(({ params }) => params[PAGE_KEY])).toEqual([2, 4]);

    pending[1].resolve(page(4));
    await Promise.all([previous, next]);

    const successActions = store.actions.filter(({ type }) => type === FETCH_NESTED_STEP_SUCCESS);
    expect(successActions).toHaveLength(2);
    expect(store.getState().log.nestedSteps[3].content).toEqual([
      { id: 20 },
      { id: 30 },
      { id: 40 },
    ]);
    expect(store.getState().log.nestedSteps[3].page).toMatchObject({
      firstNumber: 2,
      number: 4,
      loaded: 3,
    });
  });

  test('a load queued behind a failed one still runs and reports its result', async () => {
    const pending = [];
    fetch.mockImplementation(
      (url, { params }) =>
        new Promise((resolve, reject) => {
          pending.push({ params, resolve, reject });
        }),
    );
    const store = createStore({
      content: [{ id: 30 }],
      page: { number: 3, firstNumber: 3, totalPages: 5 },
    });

    const first = runSaga(store, fetchNestedStep, { payload: { id: 3 } }).done;
    const second = runSaga(store, fetchNestedStep, { payload: { id: 3 } }).done;
    await flush();
    pending[0].reject(new Error('boom'));
    await flush();
    expect(pending).toHaveLength(2);
    pending[1].resolve(page(4));
    await Promise.all([first, second]);

    expect(store.actions.map(({ type }) => type)).toEqual(
      expect.arrayContaining([FETCH_NESTED_STEP_SUCCESS]),
    );
    expect(store.getState().log.nestedSteps[3].content).toEqual([{ id: 30 }, { id: 40 }]);
  });

  test('a "Next" queued behind loading the whole step requests nothing', async () => {
    const pending = deferredFetches();
    const store = createStore({
      content: [{ id: 30 }],
      page: { number: 3, firstNumber: 3, totalPages: 5 },
    });

    const all = runSaga(store, fetchNestedStep, { payload: { id: 3, loadDirection: ALL } }).done;
    const next = runSaga(store, fetchNestedStep, {
      payload: { id: 3, loadDirection: NEXT },
    }).done;
    await flush();
    pending[0].resolve({
      content: [{ id: 10 }, { id: 20 }, { id: 30 }],
      page: { number: 1, size: MAX_PAGE_SIZE, totalElements: 3, totalPages: 1 },
    });
    await Promise.all([all, next]);

    expect(pending).toHaveLength(1);
    expect(store.actions.filter(({ type }) => type === FETCH_NESTED_STEP_SUCCESS)).toHaveLength(2);
    expect(store.getState().log.nestedSteps[3].content).toEqual([
      { id: 10 },
      { id: 20 },
      { id: 30 },
    ]);
  });

  test('a second "Previous" queued behind the one that loads the first page requests nothing', async () => {
    const pending = deferredFetches();
    const store = createStore({ content: [{ id: 20 }], page: { number: 2, firstNumber: 2 } });

    const first = runSaga(store, fetchNestedStep, {
      payload: { id: 3, loadDirection: PREVIOUS },
    }).done;
    const second = runSaga(store, fetchNestedStep, {
      payload: { id: 3, loadDirection: PREVIOUS },
    }).done;
    await flush();
    pending[0].resolve(page(1));
    await Promise.all([first, second]);

    expect(pending.map(({ params }) => params[PAGE_KEY])).toEqual([1]);
    expect(store.getState().log.nestedSteps[3].content).toEqual([{ id: 10 }, { id: 20 }]);
  });
});
