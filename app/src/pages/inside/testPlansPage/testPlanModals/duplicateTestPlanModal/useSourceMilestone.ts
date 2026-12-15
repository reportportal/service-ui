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
import { isNil } from 'es-toolkit';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { projectKeySelector } from 'controllers/project';
import type { TmsMilestoneRS } from 'controllers/milestone';

/**
 * The Milestone of the source Test Plan, preselected as the target of the copy. If it cannot be
 * loaded, the field stays empty and the user picks a Milestone; `error` lets a caller report it.
 */
export const useSourceMilestone = (milestoneId: number | undefined) => {
  const projectKey = useSelector(projectKeySelector);
  const [milestone, setMilestone] = useState<TmsMilestoneRS | null>(null);
  const [isLoading, setIsLoading] = useState(!isNil(milestoneId));
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (isNil(milestoneId)) {
      return undefined;
    }

    let isActual = true;

    fetch<TmsMilestoneRS>(URLS.tmsMilestoneById(projectKey, milestoneId))
      .then((response) => {
        if (isActual) {
          setMilestone(response);
        }
      })
      .catch((fetchError: unknown) => {
        // the field stays empty: the user picks a Milestone
        if (isActual) {
          setError(fetchError);
        }
      })
      .finally(() => {
        if (isActual) {
          setIsLoading(false);
        }
      });

    return () => {
      isActual = false;
    };
  }, [projectKey, milestoneId]);

  return { milestone, isLoading, error };
};
