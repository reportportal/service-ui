import type { TestPlanDto } from 'controllers/testPlan/types';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';

export interface AddTestCasesToTestPlanModalData {
  folderId?: number;
  itemCount?: number;
  selectedTestCaseIds?: number[];
  // "Select all": the test cases of the list; selectedCount is their number
  selection?: BatchSelection;
  selectedCount?: number;
}

export interface AddTestCasesToTestPlanModalProps {
  data: AddTestCasesToTestPlanModalData;
}

export interface AddTestCasesToTestPlanFormData {
  selectedTestPlan: TestPlanDto;
}
