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

export enum TestPlanLinkMode {
  EXISTING = 'existing',
  NEW = 'new',
}

export const TEST_PLAN_LINK_FIELD_NAMES = {
  LINK_TO_TEST_PLAN: 'linkToTestPlan',
  MODE: 'testPlanMode',
  MILESTONE: 'milestone',
  TEST_PLAN: 'testPlan',
  NEW_TEST_PLAN_NAME: 'newTestPlan.name',
  NEW_TEST_PLAN_DESCRIPTION: 'newTestPlan.description',
  NEW_TEST_PLAN_ATTRIBUTES: 'newTestPlan.attributes',
} as const;

// The fields drawn by the toggle, the segment control and the Milestone -> Test Plan picker.
export const TEST_PLAN_LINK_CONTROL_FIELDS = [
  TEST_PLAN_LINK_FIELD_NAMES.LINK_TO_TEST_PLAN,
  TEST_PLAN_LINK_FIELD_NAMES.MODE,
  TEST_PLAN_LINK_FIELD_NAMES.MILESTONE,
  TEST_PLAN_LINK_FIELD_NAMES.TEST_PLAN,
];

export enum TestPlanLinkError {
  SELECT_MILESTONE = 'selectMilestone',
  SELECT_TEST_PLAN = 'selectTestPlan',
  TEST_PLAN_NAME_REQUIRED = 'testPlanNameRequired',
  TEST_PLAN_NAME_TAKEN = 'testPlanNameTaken',
}

export enum TestPlanChange {
  CHANGED = 'changed',
  REMOVED = 'removed',
}

export const TEST_PLAN_NAME_MAX_LENGTH = 255;
export const TEST_PLAN_DESCRIPTION_MAX_LENGTH = 2048;
