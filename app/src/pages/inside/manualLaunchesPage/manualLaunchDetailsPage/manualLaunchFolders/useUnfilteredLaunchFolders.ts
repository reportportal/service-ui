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

import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { projectKeySelector } from 'controllers/project';
import type { ManualLaunchFolder, ManualLaunchFoldersResponse } from 'controllers/manualLaunch';

const PAGE_SIZE = 1000;

interface UseUnfilteredLaunchFoldersParams {
  launchId: string | number;
  isEnabled: boolean;
}

interface UnfilteredLaunchFolders {
  folders: ManualLaunchFolder[];
  isLoading: boolean;
}

const EMPTY_FOLDERS: ManualLaunchFolder[] = [];

export const fetchAllLaunchFolders = async (
  projectKey: string,
  launchId: string | number,
  signal: AbortSignal,
  offset = 0,
): Promise<ManualLaunchFolder[]> => {
  const response = await fetch<ManualLaunchFoldersResponse>(
    URLS.manualLaunchFolders(projectKey, launchId, { offset, limit: PAGE_SIZE }),
    { signal },
  );
  const nextOffset = offset + PAGE_SIZE;

  if (nextOffset >= response.page.totalElements || signal.aborted) {
    return response.content;
  }

  return [
    ...response.content,
    ...(await fetchAllLaunchFolders(projectKey, launchId, signal, nextOffset)),
  ];
};

/**
 * The launch folder list is requested with the execution filters, so it is empty when a filter
 * matches nothing. In that case the folders of the launch are loaded without filters, so the tree
 * stays on screen (EPMRPP-123508).
 */
export const useUnfilteredLaunchFolders = ({
  launchId,
  isEnabled,
}: UseUnfilteredLaunchFoldersParams): UnfilteredLaunchFolders => {
  const projectKey = useSelector(projectKeySelector);
  const [result, setResult] = useState<{ key: string; folders: ManualLaunchFolder[] } | null>(null);
  const requestKey = `${projectKey}:${launchId}`;

  useEffect(() => {
    if (!isEnabled || !projectKey) {
      return undefined;
    }

    const controller = new AbortController();

    fetchAllLaunchFolders(projectKey, launchId, controller.signal)
      .then((folders) => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, folders });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult({ key: requestKey, folders: EMPTY_FOLDERS });
        }
      });

    return () => controller.abort();
  }, [isEnabled, projectKey, launchId, requestKey]);

  const isCurrent = result?.key === requestKey;

  return {
    folders: isEnabled && isCurrent ? result.folders : EMPTY_FOLDERS,
    isLoading: isEnabled && !isCurrent,
  };
};
