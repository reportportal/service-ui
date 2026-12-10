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

import { MessageDescriptor } from 'react-intl';

import { messages as tagListMessages } from 'pages/inside/productVersionPage/linkedTestCasesTab/tagList/messages';
import { messages as manualLaunchesFilterMessages } from 'pages/inside/manualLaunchesPage/manualLaunchesFilterSidePanel/messages';
import { commonMessages as testCaseLibraryMessages } from 'pages/inside/testCaseLibraryPage/commonMessages';
import { messages as importTestCaseMessages } from 'pages/inside/testCaseLibraryPage/importTestCaseModal/messages';
import { createMilestoneModalMessages } from 'pages/inside/testPlansPage/milestones/milestoneModals/createMilestoneModal/messages';
import { messages as testPlanLoadErrorMessages } from 'pages/inside/testPlansPage/testPlanDetailsPage/testPlanLoadError/messages';

// US-TMS-LTC-013: button and link labels are written in Title Case.
describe('TMS button and link labels', () => {
  test.each<[string, MessageDescriptor, string]>([
    ['Tags show all link', tagListMessages.showAll, 'Show All'],
    ['Tags show less link', tagListMessages.showLess, 'Show Less'],
    ['Tags hide all link', tagListMessages.hideAll, 'Hide All'],
    [
      'Manual Launches toolbar clear button (aria-label)',
      manualLaunchesFilterMessages.clearAllFiltersAriaLabel,
      'Clear All Filters',
    ],
    ['tag popover create button', testCaseLibraryMessages.createNew, 'Create New'],
    ['import template link', importTestCaseMessages.downloadTemplate, 'Download Template'],
    ['Edit Milestone save button', createMilestoneModalMessages.saveMilestoneChanges, 'Save Changes'],
    ['Test Plan load error button', testPlanLoadErrorMessages.retry, 'Try Again'],
  ])('%s reads in Title Case', (_name, message, expected) => {
    expect(message.defaultMessage).toBe(expected);
  });
});
