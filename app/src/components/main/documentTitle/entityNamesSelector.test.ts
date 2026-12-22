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
  MANUAL_LAUNCH_DETAILS_PAGE,
  MANUAL_LAUNCH_EXECUTION_PAGE,
  PRODUCT_VERSION_TAB_PAGE,
  PROJECT_DASHBOARD_ITEM_PAGE,
  PROJECT_TEST_PLAN_DETAILS_PAGE,
  TEST_CASE_LIBRARY_PAGE,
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
  activeManualLaunch,
  executionData,
  testCaseDetails,
  activeTestPlan,
}: {
  type: string;
  payload?: Record<string, string>;
  parentItems?: unknown[];
  activeDashboardItem?: unknown;
  activeManualLaunch?: unknown;
  executionData?: unknown;
  testCaseDetails?: unknown;
  activeTestPlan?: unknown;
}) => ({
  location: { type, payload },
  testItem: { parentItems },
  dashboards: { activeDashboardItem },
  manualLaunch: { activeManualLaunch },
  activeManualLaunchExecution: { data: executionData },
  testCase: { details: { data: testCaseDetails } },
  testPlan: { activeTestPlan },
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

  test('returns manual launch name with number', () => {
    const state = createState({
      type: MANUAL_LAUNCH_DETAILS_PAGE,
      payload: { launchId: '17' },
      activeManualLaunch: { id: 17, name: 'Regression run', number: 1 },
    });

    expect(entityNamesSelector(state)).toEqual(['Regression run #1']);
  });

  test('returns test case and manual launch on execution page', () => {
    const state = createState({
      type: MANUAL_LAUNCH_EXECUTION_PAGE,
      payload: { launchId: '17', testCaseId: '144', executionId: '14' },
      activeManualLaunch: { id: 17, name: 'Regression run', number: 1 },
      executionData: { id: 14, testCaseName: 'Install app' },
    });

    expect(entityNamesSelector(state)).toEqual(['Install app', 'Regression run #1']);
  });

  test('does not return previous manual launch or execution', () => {
    const state = createState({
      type: MANUAL_LAUNCH_EXECUTION_PAGE,
      payload: { launchId: '18', testCaseId: '144', executionId: '15' },
      activeManualLaunch: { id: 17, name: 'Regression run', number: 1 },
      executionData: { id: 14, testCaseName: 'Install app' },
    });

    expect(entityNamesSelector(state)).toEqual([]);
  });

  test('returns test case name in test library', () => {
    const state = createState({
      type: TEST_CASE_LIBRARY_PAGE,
      payload: { testCasePageRoute: 'test-cases/144' },
      testCaseDetails: { id: 144, name: 'Install app' },
    });

    expect(entityNamesSelector(state)).toEqual(['Install app']);
  });

  test('returns test plan name', () => {
    const state = createState({
      type: PROJECT_TEST_PLAN_DETAILS_PAGE,
      payload: { testPlanId: '5' },
      activeTestPlan: { id: 5, name: 'Release 5.14' },
    });

    expect(entityNamesSelector(state)).toEqual(['Release 5.14']);
  });

  test('returns product version from URL', () => {
    const state = createState({
      type: PRODUCT_VERSION_TAB_PAGE,
      payload: { productVersionId: '5.14.0', productVersionTab: 'documentation' },
    });

    expect(entityNamesSelector(state)).toEqual(['5.14.0']);
  });

  test('returns numeric product version from URL as text', () => {
    const state = createState({
      type: PRODUCT_VERSION_TAB_PAGE,
      payload: { productVersionId: 5.14 as unknown as string, productVersionTab: 'documentation' },
    });

    expect(entityNamesSelector(state)).toEqual(['5.14']);
  });

  test('returns nothing on pages without entity', () => {
    expect(entityNamesSelector(createState({ type: PROJECT_FILTERS_PAGE }))).toEqual([]);
  });
});
