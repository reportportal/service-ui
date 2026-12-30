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
import { LOGOUT } from 'controllers/auth';
import { canWorkWithFilters } from 'common/utils/permissions';
import { SHOW_DEFAULT_ERROR_NOTIFICATION } from 'controllers/notification/constants';
import { getLoadedActiveFilter, loadMoreSearchedItemsFromWidget } from './sagas';
import { searchItemWidgetDetailsAction } from './actionCreators';

jest.mock('common/utils/permissions', () => ({
  ...jest.requireActual('common/utils/permissions'),
  canWorkWithFilters: jest.fn(),
}));

jest.mock('controllers/pages', () => ({
  ...jest.requireActual('controllers/pages'),
  userRolesSelector: () => ({}),
}));

describe('controllers/testItem/sagas getLoadedActiveFilter', () => {
  const filter = { id: 15800 };
  const run = (filters) => {
    const listeners = new Set();
    const store = { state: { location: { payload: { filterId: 15800 } }, filters } };
    const task = runSaga(
      {
        subscribe: (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        dispatch: () => {},
        getState: () => store.state,
      },
      getLoadedActiveFilter,
    );
    const emit = (action) => {
      listeners.forEach((listener) => listener(action));
    };
    const update = (newFilters) => {
      store.state = { ...store.state, filters: newFilters };
      emit({ type: 'filtersUpdated' });
    };
    return { task, update, emit };
  };

  test('waits for the user filters before looking for the active one', async () => {
    canWorkWithFilters.mockReturnValue(true);
    const { task, update } = run({ launchesFilters: [], launchesFiltersReady: false });
    expect(task.isRunning()).toBe(true);

    update({ launchesFilters: [filter], launchesFiltersReady: true });

    await expect(task.done).resolves.toEqual({ activeFilter: filter, loggedOut: false });
  });

  test('does not wait without the permission to work with filters', async () => {
    canWorkWithFilters.mockReturnValue(false);
    const { task } = run({ launchesFilters: [], launchesFiltersReady: false });

    await expect(task.done).resolves.toEqual({ activeFilter: undefined, loggedOut: false });
  });

  test('stops waiting on logout', async () => {
    canWorkWithFilters.mockReturnValue(true);
    const { task, emit } = run({ launchesFilters: [], launchesFiltersReady: false });
    expect(task.isRunning()).toBe(true);

    emit({ type: LOGOUT });

    await expect(task.done).resolves.toEqual({ activeFilter: undefined, loggedOut: true });
  });
});

describe('controllers/testItem/sagas loadMoreSearchedItemsFromWidget', () => {
  test('stops loading and keeps the shown items when "Load more" fails', () => {
    const widgetSearch = { searchCriteria: {}, page: { number: 1 }, content: [{ id: 1 }] };
    const gen = loadMoreSearchedItemsFromWidget({ payload: { widgetId: 7 } });
    gen.next(); // select searched items
    gen.next({ 7: widgetSearch }); // loadingMore: true
    gen.next(); // fetch
    gen.throw({ message: 'Server error' }); // select the latest searched items
    const resetStep = gen.next({ 7: widgetSearch });
    expect(resetStep.value.PUT.action).toEqual(
      searchItemWidgetDetailsAction({ 7: { ...widgetSearch, loadingMore: false } }),
    );
    expect(gen.next().value.PUT.action.type).toBe(SHOW_DEFAULT_ERROR_NOTIFICATION);
    expect(gen.next().done).toBe(true);
  });

  test('keeps the results of a search that ended while "Load more" was pending when it fails', () => {
    const widgetSearch = {
      searchCriteria: { name: 'old' },
      page: { number: 1 },
      content: [{ id: 1 }],
    };
    const newerSearch = {
      searchCriteria: { name: 'new' },
      page: { number: 0 },
      content: [{ id: 2 }],
    };
    const gen = loadMoreSearchedItemsFromWidget({ payload: { widgetId: 7 } });
    gen.next(); // select searched items
    gen.next({ 7: widgetSearch }); // loadingMore: true
    gen.next(); // fetch
    gen.throw({ message: 'Server error' }); // select the latest searched items
    const resetStep = gen.next({ 7: newerSearch });
    expect(resetStep.value.PUT.action).toEqual(
      searchItemWidgetDetailsAction({ 7: { ...newerSearch, loadingMore: false } }),
    );
  });
});
