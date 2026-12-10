import type { ReactNode } from 'react';
import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';

export interface AddTestCasesToTestPlanModalData {
  folderId?: number;
  itemCount?: number;
  selectedTestCaseIds?: number[];
  /** Name of the single Test Case being added, shown in the intro of the modal. */
  testCaseName?: string;
  /** Shown under the intro, e.g. when the Test Cases come from a Manual Launch. */
  infoMessage?: ReactNode;
}

export interface AddTestCasesToTestPlanModalProps {
  data: AddTestCasesToTestPlanModalData;
}

export interface AddTestCasesToTestPlanFormData {
  milestone?: TmsMilestoneRS | null;
  selectedTestPlan: TestPlanDto;
}
