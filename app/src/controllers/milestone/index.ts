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

export {
  GET_MILESTONES,
  MILESTONES_NAMESPACE,
  MILESTONES_SEARCH_QUERY_KEY,
  defaultMilestoneQueryParams,
  MilestoneType,
  MilestoneStatus,
} from './constants';
export type {
  TmsMilestoneRS,
  TmsMilestonePageRS,
  TmsMilestoneType,
  TmsMilestoneStatus,
  TmsTestPlanInMilestoneRS,
  CreateMilestonePayload,
} from './constants';
export { getMilestonesAction } from './actionCreators';
export type { PaginationOffsetLimit } from 'types/common';
export { milestoneSagas } from './sagas';
export { milestoneReducer } from './reducer';
export {
  milestonesSelector,
  milestonesPageSelector,
  milestonesLoadingSelector,
  milestonesSearchQuerySelector,
} from './selectors';
export type { MilestoneState, MilestoneSelectorsRootState, GetMilestonesAction } from './types';
export {
  milestoneTestPlansAsTestPlanDtos,
  isSearchMatch,
  filterMilestoneTestPlansBySearch,
} from './utils';
