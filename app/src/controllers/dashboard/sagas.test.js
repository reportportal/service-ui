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
import { fetchDashboardsAction } from './actionCreators';
import { DASHBOARD_NAME_FILTER_KEY, SET_UNFILTERED_TOTAL_DASHBOARDS } from './constants';
import { fetchDashboards } from './sagas';

jest.mock('common/utils/fetch', () => ({
  ...jest.requireActual('common/utils/fetch'),
  fetch: jest.fn(),
}));

describe('controllers/dashboard/sagas', () => {
  const search = { [DASHBOARD_NAME_FILTER_KEY]: 'demo' };

  // returns the values the unfiltered total was set to
  const run = async (params, dashboards) => {
    const dispatched = [];
    const state = { location: { query: {} }, user: {}, dashboards };
    await runSaga(
      { dispatch: (action) => dispatched.push(action), getState: () => state },
      fetchDashboards,
      fetchDashboardsAction(params),
    ).done;
    return dispatched
      .filter(({ type }) => type === SET_UNFILTERED_TOTAL_DASHBOARDS)
      .map(({ payload }) => payload);
  };

  beforeEach(() => {
    fetch.mockReset();
  });

  test('keeps the known total during a search without an extra request', async () => {
    expect(await run(search, { pagination: { totalElements: 3000 } })).toEqual([3000]);
    expect(
      await run(search, { pagination: { totalElements: 5 }, unfilteredTotal: 3000 }),
    ).toEqual([3000]);
    expect(fetch).not.toHaveBeenCalled();
  });

  test('requests the total when the page is opened with a search', async () => {
    fetch.mockResolvedValue({ page: { totalElements: 3000 } });

    expect(await run(search, { pagination: {} })).toEqual([null, 3000]);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0][0]).not.toContain(DASHBOARD_NAME_FILTER_KEY);
  });

  test('ignores a failed total request', async () => {
    fetch.mockRejectedValue(new Error('failed'));

    expect(await run(search, { pagination: {} })).toEqual([null]);
  });

  test('resets the total when the search is cleared', async () => {
    expect(
      await run({}, { pagination: { totalElements: 5 }, unfilteredTotal: 3000 }),
    ).toEqual([null]);
    expect(fetch).not.toHaveBeenCalled();
  });
});
