import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';

export interface AddTestCasesToTestPlanModalData {
  folderId?: number;
  itemCount?: number;
  selectedTestCaseIds?: number[];
  /** Name of the single Test Case being added, shown in the intro of the modal. */
  testCaseName?: string;
}

export interface AddTestCasesToTestPlanModalProps {
  data: AddTestCasesToTestPlanModalData;
}

export interface AddTestCasesToTestPlanFormData {
  milestone?: TmsMilestoneRS | null;
  selectedTestPlan: TestPlanDto;
}
