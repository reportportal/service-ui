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
  selectPriority: {
    id: 'FilterSidePanel.selectPriority',
    defaultMessage: 'Select priority level',
  },
  selectTags: {
    id: 'FilterSidePanel.selectTags',
    defaultMessage: 'Search and select tags to filter',
  },
  requirements: {
    id: 'FilterSidePanel.requirements',
    defaultMessage: 'Requirements',
  },
  requirementsHelpText: {
    id: 'FilterSidePanel.requirementsHelpText',
    defaultMessage:
      'Enter a requirement ID, a link or any text. Test cases that match at least one value are shown.',
  },
  requirementPlaceholder: {
    id: 'FilterSidePanel.requirementPlaceholder',
    defaultMessage: 'Enter link, requirement ID or description',
  },
  addRequirement: {
    id: 'FilterSidePanel.addRequirement',
    defaultMessage: 'Add Requirement',
  },
  requirementFieldLabel: {
    id: 'FilterSidePanel.requirementFieldLabel',
    defaultMessage: 'Requirement {number}',
  },
  removeRequirement: {
    id: 'FilterSidePanel.removeRequirement',
    defaultMessage: 'Remove requirement',
  },
  status: {
    id: 'FilterSidePanel.status',
    defaultMessage: 'Status',
  },
  selectExecutionStatuses: {
    id: 'FilterSidePanel.selectExecutionStatuses',
    defaultMessage: 'Select execution statuses',
  },
});
