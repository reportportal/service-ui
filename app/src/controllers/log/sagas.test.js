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
import { FAILED } from 'common/constants/testStatuses';
import {
  fetchNestedStepErrorAction,
  fetchNestedStepStartAction,
  fetchNestedStepSuccessAction,
  loadMoreNestedStepAction,
  toggleNestedStepAction,
} from './nestedSteps/actionCreators';
import { LOAD_MORE_NESTED_STEP } from './nestedSteps/constants';
import { nestedStepsReducer } from './nestedSteps/reducer';
import { fetchLog as fetchLogAction, setPageLoadingAction } from './actionCreators';
import {
  loadStep,
  waitLoadAllNestedSteps,
  fetchHistoryItems,
  fetchWholePage,
  fetchLog,
} from './sagas';

jest.mock('./sagaUtils', () => ({
  // the logs page shows page 1
  collectLogPayload: () => ({ query: { 'page.page': 1 } }),
}));
jest.mock('controllers/user', () => ({
  ...jest.requireActual('controllers/user'),
  logsPaginationEnabledSelector: () => true,
}));

describe('controllers/log/sagas loadStep', () => {
  test('finishes as soon as the requested step fails to load', () => {
    const gen = loadStep({ id: 5, errorLogPage: 2 });
    expect(gen.next().value.PUT.action).toEqual(
      loadMoreNestedStepAction({ id: 5, errorLogPage: 2 }),
    );

    const { pattern } = gen.next().value.TAKE;
    expect(pattern(fetchNestedStepErrorAction({ message: 'x' }, 5))).toBe(true);
    expect(pattern(fetchNestedStepErrorAction({ message: 'x' }, 6))).toBe(false);
    expect(pattern(fetchNestedStepSuccessAction({ id: 5 }))).toBe(true);
    expect(pattern(fetchNestedStepSuccessAction({ id: 6 }))).toBe(false);

    expect(gen.next(fetchNestedStepErrorAction({ message: 'x' }, 5))).toEqual({
      done: true,
      value: false,
    });
  });

  test('resolves to true when the requested step loads', () => {
    const gen = loadStep({ id: 5 });
    gen.next();
    gen.next();
    expect(gen.next(fetchNestedStepSuccessAction({ id: 5 }))).toEqual({ done: true, value: true });
  });
});

describe('controllers/log/sagas waitLoadAllNestedSteps', () => {
  const nestedSteps = {
    1: {
      content: [
        { id: 5, hasContent: true, status: 'FAILED' },
        { id: 6, hasContent: true, status: 'FAILED' },
      ],
    },
  };

  test('stops unfolding the failed steps when one of them fails to load', () => {
    const gen = waitLoadAllNestedSteps();
    gen.next(); // select nested steps
    gen.next(nestedSteps); // select step 5
    const loadStepCall = gen.next({ initial: true }).value.CALL;
    expect(loadStepCall.fn).toBe(loadStep);
    expect(loadStepCall.args).toEqual([{ id: 5 }]);

    // no new request for step 5 or 6, and no recursion
    expect(gen.next(false)).toEqual({ done: true, value: false });
  });

  test('keeps unfolding after a step loads', () => {
    const gen = waitLoadAllNestedSteps();
    gen.next();
    gen.next(nestedSteps);
    gen.next({ initial: true }); // load step 5
    expect(gen.next(true).value.CALL.fn).toBe(waitLoadAllNestedSteps);
    gen.next(true); // select step 6
    expect(gen.next({ initial: false })).toEqual({ done: true, value: true });
  });
});

describe('controllers/log/sagas history errors', () => {
  test('fetchHistoryItems reports a failed request and still runs the callback', () => {
    const callback = jest.fn();
    const gen = fetchHistoryItems({ payload: { callback } });
    let step = gen.next();
    while (!step.value.CALL || step.value.CALL.args.length === 0) {
      step = gen.next([]);
    }
    const errorStep = gen.throw({ message: 'History is unavailable' });
    expect(errorStep.value.CALL.args).toEqual([{ payload: { message: 'History is unavailable' } }]);
    expect(gen.next().done).toBe(true);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('fetchWholePage hides the page spinner when loading fails', () => {
    const gen = fetchWholePage();
    expect(gen.next().value.PUT.action).toEqual(setPageLoadingAction(true));
    gen.next();
    expect(gen.throw(new Error('boom')).value.PUT.action).toEqual(setPageLoadingAction(false));
  });
});

describe('controllers/log/sagas fetchLog', () => {
  const PARENT_ID = 20;
  const CHILD_ID = 21;
  const LOG_ID = 107;
  // the error log is in a FAILED step inside of a PASSED step, both on page 1
  const logInfo = {
    id: LOG_ID,
    pagesLocation: [{ [PARENT_ID]: 1 }, { [CHILD_ID]: 1 }, { [LOG_ID]: 1 }],
  };
  const LOADED_CONTENT = {
    [PARENT_ID]: [{ id: 201 }, { id: CHILD_ID, hasContent: true, status: FAILED }],
    [CHILD_ID]: [{ id: LOG_ID }],
  };

  // the nested steps saga is replaced by a load of the step content
  const runFetchLog = (nestedSteps = {}) => {
    let state = { log: { nestedSteps } };
    const listeners = [];
    const dispatched = [];
    const callback = jest.fn();
    const dispatch = (action) => {
      dispatched.push(action);
      state = { log: { nestedSteps: nestedStepsReducer(state.log.nestedSteps, action) } };
      listeners.forEach((listener) => listener(action));
      if (action.type === LOAD_MORE_NESTED_STEP) {
        const { id } = action.payload;
        dispatch(fetchNestedStepStartAction({ id }));
        Promise.resolve().then(() =>
          dispatch(
            fetchNestedStepSuccessAction({ id, content: LOADED_CONTENT[id], page: { number: 1 } }),
          ),
        );
      }
    };
    const subscribe = (listener) => {
      listeners.push(listener);
      return () => listeners.splice(listeners.indexOf(listener), 1);
    };
    const task = runSaga(
      { subscribe, dispatch, getState: () => state },
      fetchLog,
      fetchLogAction(logInfo, callback),
    );
    return task.done.then(() => ({ dispatched, callback, getState: () => state }));
  };

  test('opens a FAILED step its header has not opened, the virtualised grid may not mount it', async () => {
    const { dispatched, callback, getState } = await runFetchLog();

    expect(dispatched).toContainEqual(toggleNestedStepAction({ id: PARENT_ID }));
    expect(dispatched).toContainEqual(toggleNestedStepAction({ id: CHILD_ID }));
    expect(getState().log.nestedSteps[CHILD_ID].collapsed).toBe(false);
    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('leaves a FAILED step to its header when the header is opening it', async () => {
    const { dispatched, callback } = await runFetchLog({
      // the header has already requested the step to open it
      [CHILD_ID]: {
        collapsed: true,
        loading: true,
        initial: true,
        autoExpandDone: true,
        content: [],
        page: {},
      },
    });

    expect(dispatched).toContainEqual(toggleNestedStepAction({ id: PARENT_ID }));
    expect(dispatched).not.toContainEqual(toggleNestedStepAction({ id: CHILD_ID }));
    expect(callback).toHaveBeenCalledTimes(1);
  });
});
