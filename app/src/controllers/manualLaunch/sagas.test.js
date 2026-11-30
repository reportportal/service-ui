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
import { GET_MANUAL_LAUNCHES } from './constants';
import { getManualLaunches } from './sagas';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('controllers/project', () => ({
  projectKeySelector: () => 'project_key',
}));

const run = (payload) =>
  runSaga({ dispatch: () => {}, getState: () => ({}), onError: () => {} }, getManualLaunches, {
    type: GET_MANUAL_LAUNCHES,
    payload,
  }).done;

const requestedQuery = () => new URL(fetch.mock.calls[0][0], 'http://host').searchParams;

describe('getManualLaunches', () => {
  beforeEach(() => {
    fetch.mockReset();
    fetch.mockResolvedValue({ content: [], page: {} });
  });

  // Both ends of the "Start time" range filter the launch start time; the "to" end used to be
  // sent as filter.lt.endTime, which also dropped launches that are still running.
  it('sends both ends of the start time range as startTime conditions', async () => {
    await run({ limit: 10, offset: 0, filterStartTimeFrom: 1000, filterEndTimeTo: 2000 });

    const query = requestedQuery();
    expect(query.get('filter.gt.startTime')).toBe('1000');
    expect(query.get('filter.lt.startTime')).toBe('2000');
    expect(query.has('filter.lt.endTime')).toBe(false);
  });

  it('sends no time condition when the range is not set', async () => {
    await run({ limit: 10, offset: 0 });

    const query = requestedQuery();
    expect(query.has('filter.gt.startTime')).toBe(false);
    expect(query.has('filter.lt.startTime')).toBe(false);
  });
});
