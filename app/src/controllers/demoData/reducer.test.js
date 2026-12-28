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

import {
  fetchDemoDataStatusAction,
  finishDemoDataOperationAction,
  setDemoDataJobAction,
  setDemoDataKeptAction,
  setDemoDataStatusAction,
  setDemoDataStatusFailedAction,
} from './actionCreators';
import { DEMO_DATA_DELETE, DEMO_DATA_GENERATE } from './constants';
import { demoDataReducer } from './reducer';
import {
  demoDataJobSelector,
  demoDataKeptSelector,
  demoDataOperationSelector,
  demoDataStatusFailedSelector,
} from './selectors';
import { startDemoDataOperation } from './utils';

const createStore = () => {
  let state = demoDataReducer(undefined, { type: 'INIT' });
  return {
    getState: () => ({ demoData: state }),
    dispatch: (action) => {
      state = demoDataReducer(state, action);
    },
  };
};

describe('demo data operations', () => {
  test('a project runs one request at a time', () => {
    const store = createStore();

    const id = startDemoDataOperation(store, 'first', DEMO_DATA_GENERATE);

    expect(id).toBeTruthy();
    expect(startDemoDataOperation(store, 'first', DEMO_DATA_DELETE)).toBeNull();
    expect(demoDataOperationSelector(store.getState(), 'first')).toEqual({
      type: DEMO_DATA_GENERATE,
      id,
    });
  });

  test('projects do not block each other', () => {
    const store = createStore();

    startDemoDataOperation(store, 'first', DEMO_DATA_GENERATE);

    expect(startDemoDataOperation(store, 'second', DEMO_DATA_DELETE)).toBeTruthy();
  });

  test('a finished request frees its project only', () => {
    const store = createStore();
    const first = startDemoDataOperation(store, 'first', DEMO_DATA_GENERATE);
    startDemoDataOperation(store, 'second', DEMO_DATA_DELETE);

    store.dispatch(finishDemoDataOperationAction({ projectKey: 'first', id: first }));

    expect(demoDataOperationSelector(store.getState(), 'first')).toBeNull();
    expect(demoDataOperationSelector(store.getState(), 'second')?.type).toBe(DEMO_DATA_DELETE);
  });

  test('a completion of another request does not end the running one', () => {
    const store = createStore();
    const old = startDemoDataOperation(store, 'first', DEMO_DATA_GENERATE);
    store.dispatch(finishDemoDataOperationAction({ projectKey: 'first', id: old }));
    const current = startDemoDataOperation(store, 'first', DEMO_DATA_DELETE);

    store.dispatch(finishDemoDataOperationAction({ projectKey: 'first', id: old }));

    expect(demoDataOperationSelector(store.getState(), 'first')?.id).toBe(current);
  });

  test('kept objects are stored by project', () => {
    const store = createStore();

    store.dispatch(setDemoDataKeptAction({ projectKey: 'first', kept: ['a filter'] }));

    expect(demoDataKeptSelector(store.getState(), 'first')).toEqual(['a filter']);
    expect(demoDataKeptSelector(store.getState(), 'second')).toEqual([]);
  });

  test('a new request forgets the job of the earlier one of its project only', () => {
    const store = createStore();
    const job = { id: 'old', state: 'DONE', step: 'tms' };
    store.dispatch(setDemoDataJobAction({ projectKey: 'first', job }));
    store.dispatch(setDemoDataJobAction({ projectKey: 'second', job }));

    startDemoDataOperation(store, 'first', DEMO_DATA_DELETE);

    expect(demoDataJobSelector(store.getState(), 'first')).toBeNull();
    expect(demoDataJobSelector(store.getState(), 'second')).toEqual(job);
  });

  test('a failed status read is remembered until the next read or answer', () => {
    const store = createStore();

    store.dispatch(setDemoDataStatusFailedAction({ key: 'first' }));
    expect(demoDataStatusFailedSelector(store.getState(), 'first')).toBe(true);
    expect(demoDataStatusFailedSelector(store.getState(), 'second')).toBe(false);

    store.dispatch(fetchDemoDataStatusAction({ projectKey: 'first' }));
    expect(demoDataStatusFailedSelector(store.getState(), 'first')).toBe(false);

    store.dispatch(setDemoDataStatusFailedAction({ key: 'first' }));
    store.dispatch(setDemoDataStatusAction({ projectKey: 'first', status: { pack: null } }));
    expect(demoDataStatusFailedSelector(store.getState(), 'first')).toBe(false);
  });
});
