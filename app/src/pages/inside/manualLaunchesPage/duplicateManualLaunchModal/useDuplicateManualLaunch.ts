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

import { useCallback, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { isString } from 'es-toolkit/compat';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { projectKeySelector } from 'controllers/project';
import { hideModalAction } from 'controllers/modal';
import { showErrorNotification, showSuccessNotification } from 'controllers/notification';
import type { LaunchFormData } from 'pages/inside/common/launchFormFields/types';
import { messages as launchFormMessages } from 'pages/inside/common/launchFormFields/messages';
import {
  getTestPlanLinkRQ,
  isNewTestPlanRQ,
} from 'pages/inside/common/launchFormFields/testPlanLink';
import { resetHasTestPlansCache } from 'hooks/useHasTestPlans';

import { TEST_CASE_FILTER_FIELD } from './constants';
import { messages } from './messages';
import { getTestCaseFilterRQ, TestCaseFilterValue } from './utils';

export type DuplicateLaunchFormData = LaunchFormData & {
  [TEST_CASE_FILTER_FIELD]?: TestCaseFilterValue;
};

interface UseDuplicateManualLaunchParams {
  launchId: number;
  onSuccess?: () => void;
}

export const useDuplicateManualLaunch = ({
  launchId,
  onSuccess,
}: UseDuplicateManualLaunchParams) => {
  const [isLoading, setIsLoading] = useState(false);
  // blocks a second request from Enter in the form while the first one is pending
  const isPendingRef = useRef(false);
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const { formatMessage } = useIntl();

  const handleSubmit = useCallback(
    async (formValues: DuplicateLaunchFormData) => {
      if (isPendingRef.current) {
        return;
      }

      isPendingRef.current = true;
      setIsLoading(true);

      try {
        const { name, description, attributes } = formValues;
        const launchName = isString(name) ? name.trim() : '';
        const testPlan = getTestPlanLinkRQ(formValues);
        const testCaseFilter = getTestCaseFilterRQ(formValues[TEST_CASE_FILTER_FIELD]);

        // one request: the launch, an optional new test plan and the executions (one transaction)
        await fetch(URLS.manualLaunchDuplicate(projectKey, launchId), {
          method: 'POST',
          data: {
            name: launchName,
            description: description?.trim() || '',
            attributes: attributes?.filter((attr) => attr.key && attr.value) || [],
            ...(testPlan ? { testPlan } : {}),
            ...(testCaseFilter ? { testCaseFilter } : {}),
          },
        });

        if (isNewTestPlanRQ(testPlan)) {
          // "Add to Test Plan" checks whether a plan in a Milestone exists
          resetHasTestPlansCache();
        }

        dispatch(
          showSuccessNotification({
            message: isNewTestPlanRQ(testPlan)
              ? formatMessage(launchFormMessages.launchAndTestPlanCreatedSuccess, {
                  launchName,
                  testPlanName: testPlan.name,
                })
              : formatMessage(launchFormMessages.launchCreatedSuccess, { launchName }),
          }),
        );

        onSuccess?.();
        dispatch(hideModalAction());
      } catch (error: unknown) {
        // the modal stays open with the error: nothing was created
        const { message } = (error as Record<string, string>) ?? {};

        dispatch(
          showErrorNotification({ message: message || formatMessage(messages.duplicateFailed) }),
        );
      } finally {
        isPendingRef.current = false;
        setIsLoading(false);
      }
    },
    [dispatch, projectKey, formatMessage, onSuccess, launchId],
  );

  return { handleSubmit, isLoading };
};
