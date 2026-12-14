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

import { URLS } from 'common/urls';
import { MILESTONES_LIST_SORT } from 'controllers/milestone/constants';

const MILESTONES_PAGE_SIZE = 50;

// Milestones in the order of the Milestones page (unfinished first, Completed at the end); the
// server searches by name. `sort` is repeated, as the API reads one parameter per sort field.
export const getMilestonesSearchUri = (projectKey: string, search: string) =>
  URLS.tmsMilestone(
    projectKey,
    {
      ...(search ? { 'filter.cnt.name': search } : {}),
      limit: MILESTONES_PAGE_SIZE,
      offset: 0,
      sort: MILESTONES_LIST_SORT,
    },
    { arrayFormat: 'repeat' },
  );
