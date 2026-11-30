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

import { GET_MANUAL_LAUNCHES } from './constants';
import { getManualLaunches } from './sagas';

const PROJECT_KEY = 'my-organization.it2';

const getListUrl = (payload?: Parameters<typeof getManualLaunches>[0]['payload']) => {
  const saga = getManualLaunches({ type: GET_MANUAL_LAUNCHES, payload });

  saga.next(); // select project key
  saga.next(PROJECT_KEY); // FETCH_START

  // redux-saga 0.x call effect: { CALL: { args } }
  const effect = saga.next().value as { CALL: { args: [string] } };
  const [url] = effect.CALL.args;

  return new URL(url, 'http://localhost');
};

describe('getManualLaunches', () => {
  test('requests the list newest first when the payload has paging and filters', () => {
    const url = getListUrl({ offset: 20, limit: 20, searchQuery: 'smoke' });

    expect(url.pathname).toBe(`/api/v1/project/${PROJECT_KEY}/launch/manual`);
    expect(url.searchParams.get('sort')).toBe('startTime,DESC');
    expect(url.searchParams.get('offset')).toBe('20');
    expect(url.searchParams.get('filter.cnt.name')).toBe('smoke');
  });

  test('requests the list newest first without a payload', () => {
    const url = getListUrl();

    expect(url.searchParams.get('sort')).toBe('startTime,DESC');
    expect(url.searchParams.get('offset')).toBe('0');
    expect(url.searchParams.get('limit')).toBe('20');
  });
});
