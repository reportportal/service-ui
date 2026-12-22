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
  PROJECT_DASHBOARD_ITEM_PAGE,
  PROJECT_FILTERS_PAGE,
  PROJECT_LOG_PAGE,
  TEST_ITEM_PAGE,
} from 'controllers/pages/constants';
import { entityNamesSelector } from './entityNamesSelector';

const LAUNCH = { id: 71, name: 'Smoke', number: 5 };
const SUITE = { id: 2823, name: 'Login suite' };
const TEST = { id: 2824, name: 'Test A' };

const createState = ({
  type,
  payload = {},
  parentItems = [],
  activeDashboardItem,
}: {
  type: string;
  payload?: Record<string, string>;
  parentItems?: unknown[];
  activeDashboardItem?: unknown;
}) => ({
  location: { type, payload },
  testItem: { parentItems },
  dashboards: { activeDashboardItem },
});

describe('entityNamesSelector', () => {
  test('returns launch name with number on launch page', () => {
    const state = createState({
      type: TEST_ITEM_PAGE,
      payload: { testItemIds: '71' },
      parentItems: [LAUNCH],
    });

    expect(entityNamesSelector(state)).toEqual(['Smoke #5']);
  });

  test('returns opened item and its launch on deeper levels', () => {
    const state = createState({
      type: PROJECT_LOG_PAGE,
      payload: { testItemIds: '71/2823/2824' },
      parentItems: [LAUNCH, SUITE, TEST],
    });

    expect(entityNamesSelector(state)).toEqual(['Test A', 'Smoke #5']);
  });

  test('does not return names of previously opened items', () => {
    const state = createState({
      type: TEST_ITEM_PAGE,
      payload: { testItemIds: '72/3000' },
      parentItems: [LAUNCH, SUITE],
    });

    expect(entityNamesSelector(state)).toEqual([]);
  });

  test('returns dashboard name only for the dashboard from URL', () => {
    const dashboard = { id: 68, name: 'Release health' };

    expect(
      entityNamesSelector(
        createState({
          type: PROJECT_DASHBOARD_ITEM_PAGE,
          payload: { dashboardId: '68' },
          activeDashboardItem: dashboard,
        }),
      ),
    ).toEqual(['Release health']);
    expect(
      entityNamesSelector(
        createState({
          type: PROJECT_DASHBOARD_ITEM_PAGE,
          payload: { dashboardId: '77' },
          activeDashboardItem: dashboard,
        }),
      ),
    ).toEqual([]);
  });

  test('returns nothing on pages without entity', () => {
    expect(entityNamesSelector(createState({ type: PROJECT_FILTERS_PAGE }))).toEqual([]);
  });
});
