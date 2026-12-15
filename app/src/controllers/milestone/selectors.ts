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

import { PROJECT_MILESTONES_PAGE } from 'controllers/pages/constants';

import { MILESTONES_SEARCH_QUERY_KEY } from './constants';
import type { MilestoneSelectorsRootState, MilestoneState } from './types';

export const milestoneSelector = (state: MilestoneSelectorsRootState): MilestoneState =>
  state.milestone || { data: null };

export const milestonesLoadingSelector = (state: MilestoneSelectorsRootState): boolean =>
  Boolean(milestoneSelector(state).isLoading);

export const milestonesSelector = (state: MilestoneSelectorsRootState) =>
  milestoneSelector(state).data?.content;

export const milestonesPageSelector = (state: MilestoneSelectorsRootState) =>
  milestoneSelector(state).data?.page;

interface MilestonesLocationState {
  location?: { type?: string; query?: Record<string, string | undefined> };
}

// The search lives in the URL of the Milestones page, so every refetch (route thunk, Refresh Page,
// modals) keeps it. On other pages there is no search.
export const milestonesSearchQuerySelector = (state: MilestonesLocationState): string =>
  state.location?.type === PROJECT_MILESTONES_PAGE
    ? (state.location.query?.[MILESTONES_SEARCH_QUERY_KEY] ?? '').trim()
    : '';
