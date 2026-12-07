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

import { useDispatch, useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';

import { MILESTONES_PAGE_EVENTS } from 'analyticsEvents/milestonesPageEvents';
import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { useDebouncedSpinner, useQueryParams } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { hideModalAction } from 'controllers/modal';
import { showSuccessNotification, showErrorNotification } from 'controllers/notification';
import {
  defaultMilestoneQueryParams,
  getMilestonesAction,
  TmsMilestoneRS,
  CreateMilestonePayload,
} from 'controllers/milestone';

export type CreateMilestoneFormValues = CreateMilestonePayload;

export const useCreateMilestone = () => {
  const { isLoading, showSpinner, hideSpinner } = useDebouncedSpinner();
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const projectKey = useSelector(projectKeySelector);
  const queryParams = useQueryParams(defaultMilestoneQueryParams);

  const submitMilestone = async (payload: CreateMilestoneFormValues) => {
    try {
      showSpinner();

      await fetch<TmsMilestoneRS>(URLS.tmsMilestone(projectKey), {
        method: 'post',
        data: {
          name: payload.name,
          type: payload.type,
          status: payload.status,
          startDate: payload.startDate,
          endDate: payload.endDate,
          autoStartOnStartDate: payload.autoStartOnStartDate,
          autoStartOnFirstExecution: payload.autoStartOnFirstExecution,
          autoCompleteAfterDeadline: payload.autoCompleteAfterDeadline,
        },
      });

      trackEvent(MILESTONES_PAGE_EVENTS.SUBMIT_CREATE_MILESTONE);
      dispatch(hideModalAction());
      dispatch(
        showSuccessNotification({
          messageId: 'milestoneCreatedSuccess',
        }),
      );
      dispatch(getMilestonesAction(queryParams));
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
    submitMilestone,
  };
};
