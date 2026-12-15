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

import { transformLaunchToManualTestCase } from './useManualLaunches';
import type { Launch } from './types';

describe('transformLaunchToManualTestCase', () => {
  const launch = {
    id: 5,
    displayId: 'ML5',
    number: 3,
    name: 'Smoke',
    startTime: '2026-12-01T00:00:00Z',
    retentionPolicy: 'REGULAR',
    executionStatistic: { total: 2, passed: 1, failed: 0, skipped: 0, inProgress: 0, toRun: 1 },
  } as unknown as Launch;

  test.each([true, false, undefined])('keeps quickLaunch %s of the launch', (quickLaunch) => {
    expect(transformLaunchToManualTestCase({ ...launch, quickLaunch })).toEqual(
      expect.objectContaining({ id: 5, retentionPolicy: 'REGULAR', quickLaunch }),
    );
  });
});
