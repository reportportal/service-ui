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

import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';

import { TEST_PLANS_PAGE_EVENTS } from 'analyticsEvents/testPlansPageEvents';
import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { showErrorNotification, showSuccessNotification } from 'controllers/notification';
import { MANUAL_LAUNCH_EXECUTION_PAGE, urlOrganizationAndProjectSelector } from 'controllers/pages';
import { projectKeySelector } from 'controllers/project';
import { ProjectDetails } from 'pages/organization/constants';
import { Execution } from 'types/testCase';

import {
  QUICK_RUN_STATE,
  QuickRunState,
  getQuickLaunchExecution,
  getQuickRunState,
} from './quickRunUtils';

interface QuickRunResponse {
  launchId: number;
  launchName: string;
  launchCreated: boolean;
  executionId: number;
}

interface UseQuickRunParams {
  testPlanId: number | null;
  testCaseId?: number;
  executions?: Execution[];
}

interface UseQuickRunResult {
  state: QuickRunState;
  isRunning: boolean;
  runQuickRun: () => void;
}

/**
 * The primary action of the Test Plan side panel: Quick Run, Continue Testing or Open in Quick
 * Launch, depending on the Test Case execution in the Quick launch of the Test Plan.
 */
export const useQuickRun = ({
  testPlanId,
  testCaseId,
  executions,
}: UseQuickRunParams): UseQuickRunResult => {
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const projectKey = useSelector(projectKeySelector);
  const { organizationSlug, projectSlug } = useSelector(
    urlOrganizationAndProjectSelector,
  ) as ProjectDetails;
  const [isRunning, setIsRunning] = useState(false);
  // a second click before the re-render must not send a second request
  const isRunningRef = useRef(false);
  // the pending request belongs to this Test Case; closing the panel or selecting another one drops it
  const requestRef = useRef<object | null>(null);

  useEffect(
    () => () => {
      requestRef.current = null;
      isRunningRef.current = false;
      setIsRunning(false);
    },
    [testPlanId, testCaseId],
  );

  const quickLaunchExecution = getQuickLaunchExecution(executions);
  const state = getQuickRunState(quickLaunchExecution);

  const openExecution = useCallback(
    (launchId: number, executionId: number) => {
      dispatch({
        type: MANUAL_LAUNCH_EXECUTION_PAGE,
        payload: { organizationSlug, projectSlug, launchId, testCaseId, executionId },
      });
    },
    [dispatch, organizationSlug, projectSlug, testCaseId],
  );

  const runQuickRun = useCallback(() => {
    if (isRunningRef.current || !testPlanId || !testCaseId) {
      return;
    }

    if (state === QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH && quickLaunchExecution) {
      openExecution(quickLaunchExecution.launch.id, quickLaunchExecution.id);
      return;
    }

    if (state === QUICK_RUN_STATE.QUICK_RUN) {
      trackEvent(TEST_PLANS_PAGE_EVENTS.CLICK_QUICK_RUN);
    }

    const request = {};

    requestRef.current = request;
    isRunningRef.current = true;
    setIsRunning(true);

    fetch<QuickRunResponse>(URLS.testPlanTestCaseQuickRun(projectKey, testPlanId, testCaseId), {
      method: 'post',
    })
      .then(({ launchId, launchName, launchCreated, executionId }) => {
        if (launchCreated) {
          dispatch(
            showSuccessNotification({
              messageId: 'quickLaunchCreatedSuccess',
              values: { launchName },
            }),
          );
        }
        if (requestRef.current === request) {
          openExecution(launchId, executionId);
        }
      })
      .catch((error: unknown) => {
        const message = getApiErrorMessage(error);
        dispatch(
          showErrorNotification({
            message,
            messageId: message ? '' : 'errorOccurredTryAgain',
          }),
        );
      })
      .finally(() => {
        if (requestRef.current === request) {
          requestRef.current = null;
          isRunningRef.current = false;
          setIsRunning(false);
        }
      });
  }, [
    dispatch,
    openExecution,
    projectKey,
    quickLaunchExecution,
    state,
    testCaseId,
    testPlanId,
    trackEvent,
  ]);

  return { state, isRunning, runQuickRun };
};
