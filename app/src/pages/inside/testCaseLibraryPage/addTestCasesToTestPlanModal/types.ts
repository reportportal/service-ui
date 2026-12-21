import type { ReactNode } from 'react';
import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';
import type { TestPlanFormValues } from 'pages/inside/testPlansPage/testPlanModals/testPlanModal';

import type { AddToTestPlanMode } from './constants';

export interface AddTestCasesToTestPlanModalData {
  folderId?: number;
  itemCount?: number;
  selectedTestCaseIds?: number[];
  /** Name of the single Test Case being added, shown in the intro of the modal. */
  testCaseName?: string;
  /** Shown under the intro, e.g. when the Test Cases come from a Manual Launch. */
  infoMessage?: ReactNode;
  // "Select all": the test cases of the list; selectedCount is their number
  selection?: BatchSelection;
  selectedCount?: number;
}

export interface AddTestCasesToTestPlanModalProps {
  data: AddTestCasesToTestPlanModalData;
}

export interface AddTestCasesToTestPlanFormData {
  /** "Create new test plan" (default) or "Add to existing test plan". */
  mode?: AddToTestPlanMode;
  /** Add to existing test plan: the Milestone, then its Test Plan. */
  milestone?: TmsMilestoneRS | null;
  selectedTestPlan: TestPlanDto;
  /** Create new test plan: its own Milestone and the Create Test Plan fields. */
  newTestPlan?: Partial<TestPlanFormValues>;
}

/** The fields of "Create new test plan" are in a form section, so their errors are nested. */
export type AddToTestPlanFieldError = string | Partial<Record<keyof TestPlanFormValues, string>>;

/** Response of creating a Test Plan together with its Test Cases. */
export interface CreatedTestPlanWithTestCases extends TestPlanDto {
  addTestCasesStatistic?: { successCount: number };
}
