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

import { useModal } from 'common/hooks';

import { AddTestCasesToLaunchModal } from './addTestCasesToLaunchModal';
import { ADD_TEST_CASES_TO_LAUNCH_MODAL_KEY } from './constants';
import { AddTestCasesToLaunchModalProps } from './types';

export const useAddTestCasesToLaunchModal = ({
  selectedRowsIds,
  selection,
  selectedCount,
  testCases,
  testPlanId,
  onClearSelection,
  source,
  place,
}: AddTestCasesToLaunchModalProps) => {
  return useModal({
    modalKey: ADD_TEST_CASES_TO_LAUNCH_MODAL_KEY,
    renderModal: () => (
      <AddTestCasesToLaunchModal
        selectedRowsIds={selectedRowsIds}
        selection={selection}
        selectedCount={selectedCount}
        testCases={testCases}
        testPlanId={testPlanId}
        onClearSelection={onClearSelection}
        source={source}
        place={place}
      />
    ),
  });
};
