import { useEffect, useState } from 'react';
import { useExecutionRefresh } from 'pages/inside/manualLaunchesPage/executionExtensions';
import { useDispatch, useSelector } from 'react-redux';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { showErrorNotification } from 'controllers/notification';
import { projectKeySelector } from 'controllers/project';
import { Attribute, BtsTicket, ExecutionComment, TestFolder } from 'controllers/manualLaunch/types';
import { useManualLaunchId } from 'hooks/useTypedSelector';
import { UrlsHelper, ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';
import type { TestCasePriority } from 'types/testCase';
import { ManualScenario, Requirement } from 'types/testCase';

interface ExecutionItem {
  id: number;
  executionStatus: ExecutionStatus;
  executionComment: ExecutionComment | null;
  startedAt: number;
  finishedAt: number;
  duration: number;
  testCaseVersionId: number;
  testItemId: number;
  testCaseId: number;
  testCaseDisplayId?: string;
  testCaseName: string;
  testCaseDescription: string;
  testCasePriority: TestCasePriority;
  testFolder: TestFolder;
  manualScenario: ManualScenario | null;
  attributes: Attribute[];
  requirements?: Requirement[];
  btsTickets?: BtsTicket[];
}

export const useExecutionDetails = (executionId: number | null) => {
  const [executionDetails, setExecutionDetails] = useState<ExecutionItem | null>(null);
  const [refresh, setRefresh] = useState(0);
  useExecutionRefresh(() => setRefresh((value) => value + 1), executionId);
  const [isLoading, setIsLoading] = useState(true);
  const projectKey = useSelector(projectKeySelector);
  const launchId = useManualLaunchId();
  const dispatch = useDispatch();

  useEffect(() => {
    setExecutionDetails(null);
    setIsLoading(true);
  }, [executionId, launchId, projectKey]);

  useEffect(() => {
    if (!executionId || !launchId) return undefined;
    const abortController = new AbortController();

    const fetchExecutionDetails = async () => {
      try {
        const response = await fetch<ExecutionItem>(
          (URLS as UrlsHelper).manualLaunchExecutionById(projectKey, launchId, executionId),
          {
            signal: abortController.signal,
          },
        );

        if (!abortController.signal.aborted) {
          setExecutionDetails(response);
        }
      } catch {
        if (abortController.signal.aborted) {
          return;
        }

        dispatch(
          showErrorNotification({
            messageId: 'errorOccurredTryAgain',
          }),
        );
      } finally {
        if (!abortController.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchExecutionDetails();

    return () => {
      abortController.abort();
    };
  }, [executionId, projectKey, launchId, refresh, dispatch]);

  return {
    executionDetails,
    isLoading,
  };
};
