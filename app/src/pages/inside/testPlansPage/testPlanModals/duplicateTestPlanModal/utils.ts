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

import { joinNameWithSuffix } from 'common/utils/getNextDuplicateName';
import type { TmsMilestoneRS } from 'controllers/milestone';

import { NAME_FIELD_MAX_LENGTH } from '../constants';

const COPY_SUFFIX_PATTERN = / \(Copy \d+\)$/;

const getPlanNames = (milestone: TmsMilestoneRS | null | undefined) =>
  milestone?.testPlans?.map(({ name }) => name) ?? [];

/**
 * "{name} (Copy N)" with the lowest N not used by a Test Plan of the target Milestone. A source
 * that is already a copy keeps one suffix: "Plan (Copy 1)" gives "Plan (Copy 2)".
 */
export const getNextCopyName = (
  sourceName: string,
  targetMilestone: TmsMilestoneRS | null | undefined,
): string => {
  const baseName = sourceName.replace(COPY_SUFFIX_PATTERN, '').trimEnd();
  const takenNames = new Set(getPlanNames(targetMilestone));
  const getCandidate = (copyNumber: number) =>
    joinNameWithSuffix(baseName, ` (Copy ${copyNumber})`, NAME_FIELD_MAX_LENGTH);

  // one of the first (taken + 1) numbers is always free
  for (let copyNumber = 1; copyNumber <= takenNames.size; copyNumber += 1) {
    const candidate = getCandidate(copyNumber);

    if (!takenNames.has(candidate)) {
      return candidate;
    }
  }

  return getCandidate(takenNames.size + 1);
};

/**
 * The Name after the target Milestone changes: the generated name follows the Milestone, a name the
 * user typed is kept.
 */
export const getNameForTargetMilestone = (
  currentName: string,
  sourceName: string,
  previousMilestone: TmsMilestoneRS | null | undefined,
  nextMilestone: TmsMilestoneRS | null | undefined,
): string =>
  currentName === getNextCopyName(sourceName, previousMilestone)
    ? getNextCopyName(sourceName, nextMilestone)
    : currentName;
