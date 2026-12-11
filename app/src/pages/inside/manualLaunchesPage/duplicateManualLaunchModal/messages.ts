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

import { defineMessages } from 'react-intl';

export const messages = defineMessages({
  duplicateLaunch: {
    id: 'DuplicateManualLaunchModal.duplicateLaunch',
    defaultMessage: 'Duplicate Launch',
  },
  infoMessage: {
    id: 'DuplicateManualLaunchModal.infoMessage',
    defaultMessage:
      'The test cases are taken as they are now in the Test Case Library, not as they were executed in this launch. Results, comments and attachments are not copied.',
  },
  testCases: {
    id: 'DuplicateManualLaunchModal.testCases',
    defaultMessage: 'Test cases',
  },
  allTestCases: {
    id: 'DuplicateManualLaunchModal.allTestCases',
    defaultMessage: 'All test cases',
  },
  byResultsAndPriority: {
    id: 'DuplicateManualLaunchModal.byResultsAndPriority',
    defaultMessage: 'By results and priority',
  },
  executionStatus: {
    id: 'DuplicateManualLaunchModal.executionStatus',
    defaultMessage: 'Execution status',
  },
  priority: {
    id: 'DuplicateManualLaunchModal.priority',
    defaultMessage: 'Priority',
  },
  duplicateFailed: {
    id: 'DuplicateManualLaunchModal.duplicateFailed',
    defaultMessage: 'The launch could not be duplicated',
  },
});
