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

import type { TmsMilestoneRS, TmsMilestoneStatus } from 'controllers/milestone';

export type MilestoneCardProps = {
  milestone: TmsMilestoneRS;
  onEditMilestone?: (milestone: TmsMilestoneRS) => void;
  onDuplicateMilestone?: (milestone: TmsMilestoneRS) => void;
  onDeleteMilestone?: (milestone: TmsMilestoneRS) => void;
  onCreateTestPlan?: (milestone: TmsMilestoneRS) => void;
  onChangeMilestoneStatus?: (milestone: TmsMilestoneRS, targetStatus: TmsMilestoneStatus) => void;
  /** Active Milestones page search: expands the card, filters and highlights its Test Plans. */
  searchQuery?: string;
  /**
   * Expanded state outside a search; the card returns to it when the search is cleared.
   * Undefined until the user toggles the card; until then an unfinished Milestone is expanded.
   */
  isExpandedWithoutSearch?: boolean;
  /** Called when the user expands or collapses the card outside a search. */
  onExpandedWithoutSearchChange?: (milestoneId: number, isExpanded: boolean) => void;
};
