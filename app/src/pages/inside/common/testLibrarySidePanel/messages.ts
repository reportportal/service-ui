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
  testLibrary: {
    id: 'TestLibrarySidePanel.testLibrary',
    defaultMessage: 'Test Library',
  },
  hideAdded: {
    id: 'TestLibrarySidePanel.hideAdded',
    defaultMessage: 'Hide added',
  },
  searchTestCases: {
    id: 'TestLibrarySidePanel.searchTestCases',
    defaultMessage: 'Search folders and test cases',
  },
  searchPlaceholder: {
    id: 'TestLibrarySidePanel.searchPlaceholder',
    defaultMessage: 'Type to filter folders or test cases by name',
  },
  clear: {
    id: 'TestLibrarySidePanel.clear',
    defaultMessage: 'Clear',
  },
  addAndCreateLaunch: {
    id: 'TestLibrarySidePanel.addAndCreateLaunch',
    defaultMessage: 'Add & Create Launch',
  },
  addToTestPlan: {
    id: 'TestLibrarySidePanel.addToTestPlan',
    defaultMessage: 'Add to Test Plan',
  },
  selected: {
    id: 'TestLibrarySidePanel.selected',
    defaultMessage: 'selected',
  },
  failedToLoadContent: {
    id: 'TestLibrarySidePanel.failedToLoadContent',
    defaultMessage: 'Failed to load content.',
  },
  failedToLoadMoreContent: {
    id: 'TestLibrarySidePanel.failedToLoadMoreContent',
    defaultMessage: 'Failed to load more content.',
  },
  retry: {
    id: 'TestLibrarySidePanel.retry',
    defaultMessage: 'Retry',
  },
  testCasesCount: {
    id: 'TestLibrarySidePanel.testCasesCount',
    defaultMessage: '{count, plural, one {# test case} other {# test cases}}',
  },
  largeFolderAddTitle: {
    id: 'TestLibrarySidePanel.largeFolderAddTitle',
    defaultMessage: 'Add {count} test cases?',
  },
  largeFolderAddMessage: {
    id: 'TestLibrarySidePanel.largeFolderAddMessage',
    defaultMessage:
      'The dropped folders contain {count} test cases. All of them will be loaded and added, which may take a while.',
  },
});
