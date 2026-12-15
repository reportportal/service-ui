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

export const messages = defineMessages({
  description: {
    id: 'TestCaseLibraryPage.addToTestPlanModal.description',
    defaultMessage:
      'You are about to add <bold>{testPlansQuantity, number}</bold> selected {testPlansQuantity, plural, one {test case} other {test cases}} to the Test Plan.',
  },
  singleDescription: {
    id: 'TestCaseLibraryPage.addToTestPlanModal.singleDescription',
    defaultMessage: 'You are about to add <bold>{testCaseName}</bold> test case to the Test Plan.',
  },
  createNewTestPlan: {
    id: 'TestCaseLibraryPage.addToTestPlanModal.createNewTestPlan',
    defaultMessage: 'Create new test plan',
  },
  addToExistingTestPlan: {
    id: 'TestCaseLibraryPage.addToTestPlanModal.addToExistingTestPlan',
    defaultMessage: 'Add to existing test plan',
  },
});
