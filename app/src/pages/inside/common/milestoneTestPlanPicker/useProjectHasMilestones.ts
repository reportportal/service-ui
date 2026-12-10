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
import type { TmsMilestonePageRS } from 'controllers/milestone';

/**
 * Whether the project has at least one Milestone: a single request for one Milestone.
 * `null` while the answer is loading, so the fields are not shown disabled before it arrives.
 * A failed request keeps the fields enabled: the Milestone list then shows its own empty state.
 */
export const useProjectHasMilestones = (): boolean | null => {
  const projectKey = useSelector(projectKeySelector);
  // The answer is kept with its project, so another project never sees it while its own loads.
  const [result, setResult] = useState<{ projectKey: string; hasMilestones: boolean } | null>(null);

  useEffect(() => {
    let isActual = true;
    const setHasMilestones = (hasMilestones: boolean) => {
      if (isActual) {
        setResult({ projectKey, hasMilestones });
      }
    };

    fetch<TmsMilestonePageRS>(URLS.tmsMilestone(projectKey, { limit: 1, offset: 0 }))
      .then((response) => setHasMilestones(response.page.totalElements > 0))
      .catch(() => setHasMilestones(true));

    return () => {
      isActual = false;
    };
  }, [projectKey]);

  return result?.projectKey === projectKey ? result.hasMilestones : null;
};
