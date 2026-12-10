/*
 * Copyright 2025 EPAM Systems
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

export const GET_TEST_PLANS = 'getTestPlans' as const;
export const GET_TEST_PLAN = 'getTestPlan' as const;
export const TEST_PLANS_NAMESPACE = 'testPlans' as const;
export const ACTIVE_TEST_PLAN_NAMESPACE = 'activeTestPlan' as const;
export const TEST_PLAN_FOLDERS_NAMESPACE = 'testPlanFolders' as const;
export const TEST_PLAN_TEST_CASES_NAMESPACE = 'testPlanTestCases' as const;
export const defaultQueryParams = {
  sortBy: 'createdDate,desc',
  limit: 20,
  offset: 0,
};
export const defaultSortParam = 'createdDate,desc';
// Test plans linked to a milestone: the only plans the "Add to Test Plan" modal offers, so the
// check that enables the button must use the same filter.
export const MILESTONE_LINKED_PLANS_FILTER = { 'filter.ex.milestoneId': true } as const;
export const defaultTestPlanTestCasesQueryParams = {
  limit: 50,
  offset: 0,
};

export const TOGGLE_TEST_PLAN_FOLDER_EXPANSION = 'toggleTestPlanFolderExpansion' as const;
export const EXPAND_TEST_PLAN_FOLDERS_TO_LEVEL = 'expandTestPlanFoldersToLevel' as const;
export const SET_TEST_PLAN_EXPANDED_FOLDER_IDS = 'setTestPlanExpandedFolderIds' as const;
export const DELETE_TEST_PLAN_FOLDER_SUCCESS = 'deleteTestPlanFolderSuccess' as const;
export const SET_TEST_PLAN_INITIAL_EXPANDED_FOLDERS = 'setTestPlanInitialExpandedFolders' as const;
