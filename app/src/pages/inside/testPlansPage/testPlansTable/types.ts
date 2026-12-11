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

import type { SortConfig } from '@reportportal/ui-kit/table';
import type { TestPlanDto } from 'controllers/testPlan/types';

export type TestPlanRowClickKind = 'name' | 'chevron';

export interface TestPlansTableProps {
  testPlans: TestPlanDto[];
  isLoading: boolean;
  showTestPlanBusinessId?: boolean;
  analyticsPlace?: 'expanded_milestone_test_plan';
  /** Columns the user can sort by; sorting itself is done by the parent. */
  sortableColumns?: string[];
  sorting?: SortConfig | null;
  onChangeSorting?: (sortConfig?: SortConfig) => void;
  /** Search query whose matches are highlighted in Test Plan names. */
  highlightQuery?: string;
}
