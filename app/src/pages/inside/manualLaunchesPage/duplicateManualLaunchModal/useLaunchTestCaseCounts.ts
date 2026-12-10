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

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { projectKeySelector } from 'controllers/project';

import type { LaunchTestCaseCounts } from './utils';

/**
 * The executions of the source launch by status and by priority. If they cannot be loaded, the
 * counts are `null` and every checkbox stays enabled without a count.
 */
export const useLaunchTestCaseCounts = (launchId: number) => {
  const projectKey = useSelector(projectKeySelector);
  const [counts, setCounts] = useState<LaunchTestCaseCounts | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActual = true;

    fetch<LaunchTestCaseCounts>(URLS.manualLaunchTestCaseCount(projectKey, launchId))
      .then((response) => {
        if (isActual) {
          setCounts(response);
        }
      })
      .catch(() => {
        // no counts: every value can still be checked
      })
      .finally(() => {
        if (isActual) {
          setIsLoading(false);
        }
      });

    return () => {
      isActual = false;
    };
  }, [projectKey, launchId]);

  return { counts, isLoading };
};
