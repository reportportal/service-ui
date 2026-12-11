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

import { defineMessages } from 'react-intl';

export const commonMessages = defineMessages({
  pageTitle: {
    id: 'MilestonesPage.title',
    defaultMessage: 'Milestones',
  },
  refreshPage: {
    id: 'MilestonesPage.refreshPage',
    defaultMessage: 'Refresh Page',
  },
  createMilestone: {
    id: 'MilestonesPage.createMilestone',
    defaultMessage: 'Create Milestone',
  },
  searchPlaceholder: {
    id: 'MilestonesPage.searchPlaceholder',
    defaultMessage: 'Search by Milestone or Test Plan name',
  },
  createTestPlan: {
    id: 'TestPlanModal.createTestPlan',
    defaultMessage: 'Create Test Plan',
  },
  editTestPlan: {
    id: 'TestPlanModal.editTestPlan',
    defaultMessage: 'Edit test plan',
  },
  duplicateTestPlan: {
    id: 'TestPlanModal.duplicateTestPlan',
    defaultMessage: 'Duplicate test plan',
  },
  deleteTestPlan: {
    id: 'TestPlanModal.deleteTestPlan',
    defaultMessage: 'Delete test plan',
  },
  addTestsFromLibrary: {
    id: 'TestPlanModal.addTestsFromLibrary',
    defaultMessage: 'Add Tests from Library',
  },
});
