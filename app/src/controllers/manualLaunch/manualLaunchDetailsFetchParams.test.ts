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

import type { AppState } from 'types/store';

import { getManualLaunchDetailsFetchParams } from './manualLaunchDetailsFetchParams';

const USER_ID = 'user-1';
const SETTINGS_KEY = `${USER_ID}_settings`;

const createState = (query: Record<string, string> = {}) =>
  ({
    user: { info: { userId: USER_ID } },
    location: { payload: { launchId: '7' }, query },
  }) as unknown as AppState;

const saveExecutionsPageSize = (pageSize: number) =>
  localStorage.setItem(
    SETTINGS_KEY,
    JSON.stringify({ manualLaunchTestCaseExecutionsPageSize: pageSize }),
  );

describe('getManualLaunchDetailsFetchParams paging (EPMRPP-121576)', () => {
  afterEach(() => {
    localStorage.clear();
  });

  test('requests 50 executions per page by default, as the Test Case Library', () => {
    expect(getManualLaunchDetailsFetchParams(createState())).toMatchObject({
      offset: 0,
      limit: 50,
    });
  });

  test('keeps a saved page size', () => {
    saveExecutionsPageSize(20);

    expect(getManualLaunchDetailsFetchParams(createState())).toMatchObject({ limit: 20 });
  });

  test('keeps the page and page size of the URL', () => {
    expect(
      getManualLaunchDetailsFetchParams(createState({ offset: '200', limit: '100' })),
    ).toMatchObject({ offset: '200', limit: 100 });
  });

  test('requests 50 instead of a saved page size that is not in the page size options', () => {
    saveExecutionsPageSize(25);

    expect(getManualLaunchDetailsFetchParams(createState())).toMatchObject({ limit: 50 });
  });

  test('requests 50 instead of a URL page size that is not in the page size options', () => {
    expect(
      getManualLaunchDetailsFetchParams(createState({ offset: '0', limit: '25' })),
    ).toMatchObject({ limit: 50 });
  });
});
