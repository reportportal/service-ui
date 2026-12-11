import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';

export interface AddTestCasesToTestPlanModalData {
  folderId?: number;
  itemCount?: number;
  selectedTestCaseIds?: number[];
  /** Name of the single Test Case being added, shown in the intro of the modal. */
  testCaseName?: string;
  // "Select all": the test cases of the list; selectedCount is their number
  selection?: BatchSelection;
  selectedCount?: number;
}

export interface AddTestCasesToTestPlanModalProps {
  data: AddTestCasesToTestPlanModalData;
}

export interface AddTestCasesToTestPlanFormData {
  milestone?: TmsMilestoneRS | null;
  selectedTestPlan: TestPlanDto;
}
