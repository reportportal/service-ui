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

import { TestCase } from 'types/testCase';
import { ActionSource, AddToTestLaunchPlace } from 'analyticsEvents/testPlansPageEvents';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';

export interface AddTestCasesToLaunchModalProps {
  selectedRowsIds: number[];
  // "Select all": the test cases of the list of the plan; selectedCount is their number
  selection?: BatchSelection;
  selectedCount?: number;
  testCases: TestCase[];
  testPlanId: string;
  onClearSelection?: () => void;
  source?: ActionSource;
  place?: AddToTestLaunchPlace;
}
