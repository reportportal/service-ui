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
  HISTORY_PAGE,
  MANUAL_LAUNCH_DETAILS_PAGE,
  MANUAL_LAUNCH_EXECUTION_PAGE,
  PROJECT_DASHBOARD_ITEM_PAGE,
  PRODUCT_VERSION_PAGE,
  PRODUCT_VERSION_TAB_PAGE,
  PROJECT_DASHBOARD_PRINT_PAGE,
  PROJECT_LOG_PAGE,
  PROJECT_TEST_PLAN_DETAILS_PAGE,
  PROJECT_USERDEBUG_LOG_PAGE,
  PROJECT_USERDEBUG_TEST_ITEM_PAGE,
  TEST_CASE_DETAILS_PAGE,
  TEST_CASE_LIBRARY_PAGE,
  TEST_ITEM_PAGE,
  UNIQUE_ERRORS_PAGE,
} from 'controllers/pages/constants';
import {
  activeDashboardIdSelector,
  pageSelector,
  testItemIdsArraySelector,
} from 'controllers/pages/selectors';
import { parentItemsSelector } from 'controllers/testItem/selectors';
import { activeDashboardItemSelector } from 'controllers/dashboard/selectors';
import { payloadSelector, urlTestCaseSlugSelector } from 'controllers/pages/typed-selectors';
import {
  activeManualLaunchExecutionSelector,
  activeManualLaunchSelector,
} from 'controllers/manualLaunch/selectors';
import { activeTestPlanSelector } from 'controllers/testPlan/selectors';
import { testCaseDetailsSelector } from 'controllers/testCase/selectors';

interface NamedItem {
  id?: number | string;
  name?: string;
  number?: number;
}

const TEST_ITEM_PAGES = [
  TEST_ITEM_PAGE,
  PROJECT_LOG_PAGE,
  HISTORY_PAGE,
  UNIQUE_ERRORS_PAGE,
  PROJECT_USERDEBUG_TEST_ITEM_PAGE,
  PROJECT_USERDEBUG_LOG_PAGE,
];
const DASHBOARD_PAGES = [PROJECT_DASHBOARD_ITEM_PAGE, PROJECT_DASHBOARD_PRINT_PAGE];
const TEST_CASE_PAGES = [TEST_CASE_LIBRARY_PAGE, TEST_CASE_DETAILS_PAGE];

const isSameId = (item: NamedItem | undefined, id: string | number | undefined) =>
  !!item && id !== undefined && String(item.id) === String(id);

const getItemTitle = ({ name, number }: NamedItem) =>
  number || number === 0 ? `${name} #${number}` : name || '';

/*
 * Names of the opened entities for the tab title, the most specific first:
 * [test item, launch] on launch / suite / test / log pages, [dashboard] on dashboard page,
 * [test case, manual launch] on manual launch pages, [test case] and [test plan] in TMS,
 * [product version].
 * Parent items and active dashboard are not cleared on navigation, so a name is taken only when
 * the item id is the same as in URL. While the new item is loading the list is empty.
 */
export const entityNamesSelector = (state: unknown): string[] => {
  const page = pageSelector(state) as string | undefined;

  if (TEST_ITEM_PAGES.includes(page)) {
    const ids = testItemIdsArraySelector(state);
    const items = parentItemsSelector(state) as Array<NamedItem | undefined>;
    const leaf = items[ids.length - 1];
    const launch = items[0];

    if (!ids.length || !isSameId(leaf, ids[ids.length - 1])) {
      return [];
    }

    return ids.length > 1 && isSameId(launch, ids[0])
      ? [getItemTitle(leaf), getItemTitle(launch)]
      : [getItemTitle(leaf)];
  }

  if (DASHBOARD_PAGES.includes(page)) {
    const dashboard = activeDashboardItemSelector(state) as NamedItem | undefined;

    return isSameId(dashboard, activeDashboardIdSelector(state) as string) ? [dashboard.name] : [];
  }

  // selectors of different controllers are typed with different root state types
  const rootState = state as never;
  const payload = payloadSelector(rootState) as unknown as Record<
    string,
    string | number | undefined
  >;

  if (page === MANUAL_LAUNCH_DETAILS_PAGE || page === MANUAL_LAUNCH_EXECUTION_PAGE) {
    const launch = activeManualLaunchSelector(rootState) as NamedItem | null;
    const launchTitle = isSameId(launch, payload.launchId) ? getItemTitle(launch) : '';

    if (page === MANUAL_LAUNCH_DETAILS_PAGE) {
      return launchTitle ? [launchTitle] : [];
    }

    const execution = activeManualLaunchExecutionSelector(rootState);

    return isSameId(execution, payload.executionId)
      ? [execution.testCaseName, launchTitle].filter(Boolean)
      : [];
  }

  if (TEST_CASE_PAGES.includes(page)) {
    const testCase = testCaseDetailsSelector(rootState) as NamedItem | undefined;

    return isSameId(testCase, urlTestCaseSlugSelector(rootState)) ? [testCase.name] : [];
  }

  // product version page shows the version id from URL as its name
  if (page === PRODUCT_VERSION_PAGE || page === PRODUCT_VERSION_TAB_PAGE) {
    return payload.productVersionId || payload.productVersionId === 0
      ? [String(payload.productVersionId)]
      : [];
  }

  if (page === PROJECT_TEST_PLAN_DETAILS_PAGE) {
    const testPlan = activeTestPlanSelector(rootState) as NamedItem | null;

    return isSameId(testPlan, payload.testPlanId) ? [testPlan.name] : [];
  }

  return [];
};
