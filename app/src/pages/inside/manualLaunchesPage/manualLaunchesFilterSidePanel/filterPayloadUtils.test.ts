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

import type { ManualLaunchesFilterURLQuery } from 'common/manualLaunches/manualLaunchesFilterUrl';

import { COMPLETION_VALUES, EMPTY_FILTER, IMPORTANCE_VALUES, LAUNCH_STATUSES } from './constants';
import { buildURLQueryFromFilters, parseFiltersFromURLQuery } from './filterPayloadUtils';
import type { ManualLaunchesFilterPayload } from './types';

// The page shows "No results found" instead of "No Manual Launches yet" when a filter read back
// from the URL is active (EPMRPP-123037), so every applied filter must survive the URL round trip.
// JSON drops the undefined keys, as the URL does.
const roundTrip = (filter: Partial<ManualLaunchesFilterPayload>) =>
  parseFiltersFromURLQuery(
    JSON.parse(
      JSON.stringify(buildURLQueryFromFilters({ ...EMPTY_FILTER, ...filter })),
    ) as ManualLaunchesFilterURLQuery,
  );

describe('manual launches filter URL round trip (EPMRPP-123037)', () => {
  test('keeps no filter for the empty filter', () => {
    expect(roundTrip({})).toEqual(EMPTY_FILTER);
  });

  test.each<[string, Partial<ManualLaunchesFilterPayload>]>([
    ['statuses', { statuses: [LAUNCH_STATUSES.FAILED] }],
    ['completion', { completion: COMPLETION_VALUES.HAS_NOT_EXECUTED_TESTS }],
    ['importance', { importance: IMPORTANCE_VALUES.IMPORTANT_ONLY }],
    ['start time from', { startTime: { startDate: new Date(1700000000000) } }],
    ['start time to', { startTime: { endDate: new Date(1700000000000) } }],
    ['test plan', { testPlan: { id: 5, name: 'Regression' } }],
    ['attribute', { attributes: [{ key: 'env', value: 'prod' }] }],
    ['attribute without value', { attributes: [{ key: 'env', value: '' }] }],
  ])('keeps the %s filter', (_, filter) => {
    const [[filterName, value]] = Object.entries(filter);

    expect(roundTrip(filter)[filterName as keyof ManualLaunchesFilterPayload]).toEqual(value);
  });
});
