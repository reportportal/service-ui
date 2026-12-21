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

import { useDispatch, useSelector } from 'react-redux';
import { isNotNil, noop } from 'es-toolkit';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { useDebouncedSpinner, useQueryParams } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { hideModalAction } from 'controllers/modal';
import { showSuccessNotification, showErrorNotification } from 'controllers/notification';
import { getMilestonesAction } from 'controllers/milestone';
import { defaultQueryParams, getTestPlansAction } from 'controllers/testPlan';
import type { TestPlanDto } from 'controllers/testPlan/types';

import { TestPlanFormValues } from '../testPlanModal';
import { getPrioritiesPayload } from './testCasesBlock';

interface UseDuplicateTestPlanOptions {
  testPlanId: number;
  milestoneId?: number;
  onSuccess?: (testPlanId: number, attributesCount: number) => void;
}

export const useDuplicateTestPlan = ({
  testPlanId,
  milestoneId,
  onSuccess = noop,
}: UseDuplicateTestPlanOptions) => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const queryParams = useQueryParams(defaultQueryParams);

  const duplicateTestPlan = async (payload: TestPlanFormValues) => {
    // the copy goes to the Milestone chosen in the modal; the source plan is not changed
    const targetMilestoneId = payload.milestone?.id ?? milestoneId;

    try {
      showSpinner();

      const response = await fetch<TestPlanDto>(URLS.testPlanDuplicate(projectKey, testPlanId), {
        method: 'post',
        data: {
          name: payload.name,
          description: payload.description,
          attributes: payload.attributes,
          ...(isNotNil(targetMilestoneId) ? { milestoneId: targetMilestoneId } : {}),
          // the copy links the library Test Cases of the source plan, all or by priority
          ...getPrioritiesPayload(payload.testCases),
        },
      });

      dispatch(hideModalAction());
      dispatch(
        showSuccessNotification({
          messageId: 'testPlanDuplicatedSuccess',
        }),
      );
      dispatch(getTestPlansAction(queryParams));
      dispatch(getMilestonesAction());
      onSuccess(response.id, payload.attributes?.length ?? 0);
    } catch (error) {
      dispatch(
        showErrorNotification({
          message: getApiErrorMessage(error),
          messageId: getApiErrorMessage(error) ? '' : 'errorOccurredTryAgain',
        }),
      );
    } finally {
      hideSpinner();
    }
  };

  return {
    isLoading,
    duplicateTestPlan,
  };
};
