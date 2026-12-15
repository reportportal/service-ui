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

import { PriorityCounts, toPriorityCounts } from './utils';

/**
 * The number of Test Cases of each priority in the source Test Plan. If the counts cannot be
 * loaded, they are `null` and the checkboxes stay enabled without counts.
 */
export const usePriorityCounts = (testPlanId: number) => {
  const projectKey = useSelector(projectKeySelector);
  const [counts, setCounts] = useState<PriorityCounts | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActual = true;

    fetch<Record<string, number>>(URLS.testPlanTestCasesCountByPriority(projectKey, testPlanId))
      .then((response) => {
        if (isActual) {
          setCounts(toPriorityCounts(response));
        }
      })
      .catch(() => {
        // no counts: every priority can still be checked
      })
      .finally(() => {
        if (isActual) {
          setIsLoading(false);
        }
      });

    return () => {
      isActual = false;
    };
  }, [projectKey, testPlanId]);

  return { counts, isLoading };
};
