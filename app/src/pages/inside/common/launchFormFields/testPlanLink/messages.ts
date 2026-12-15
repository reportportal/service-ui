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
  title: {
    id: 'TestPlanLinkBlock.title',
    defaultMessage: 'Test plan',
  },
  description: {
    id: 'TestPlanLinkBlock.description',
    defaultMessage: 'Test cases of this launch are added to the test plan, and all executions count toward its coverage.',
  },
  linkToTestPlan: {
    id: 'TestPlanLinkBlock.linkToTestPlan',
    defaultMessage: 'Link to test plan',
  },
  existing: {
    id: 'TestPlanLinkBlock.existing',
    defaultMessage: 'Existing',
  },
  new: {
    id: 'TestPlanLinkBlock.new',
    defaultMessage: 'New',
  },
  testPlanName: {
    id: 'TestPlanLinkBlock.testPlanName',
    defaultMessage: 'Test plan name',
  },
  testPlanDescription: {
    id: 'TestPlanLinkBlock.testPlanDescription',
    defaultMessage: 'Test plan description',
  },
  selectTestPlan: {
    id: 'TestPlanLinkBlock.selectTestPlan',
    defaultMessage: 'Select a test plan',
  },
  testPlanNameRequired: {
    id: 'TestPlanLinkBlock.testPlanNameRequired',
    defaultMessage: 'This field is required.',
  },
  testPlanNameTaken: {
    id: 'TestPlanLinkBlock.testPlanNameTaken',
    defaultMessage: 'A test plan with this name already exists in this milestone',
  },
});
