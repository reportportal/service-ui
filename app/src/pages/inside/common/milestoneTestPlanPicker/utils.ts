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

import type { TmsMilestoneRS } from 'controllers/milestone';
import { formatIsoDateShortDashed } from 'pages/inside/testPlansPage/milestones/milestoneDateUtils';

const NO_DATE = '—';

// The second line of a Milestone option, as on the Milestones page.
export const formatMilestoneDates = ({ startDate, endDate }: TmsMilestoneRS) =>
  `${formatIsoDateShortDashed(startDate) || NO_DATE} — ${formatIsoDateShortDashed(endDate) || NO_DATE}`;

export const hasTestPlans = (milestone: TmsMilestoneRS | null): boolean =>
  !!milestone?.testPlans?.length;

export const getOptionName = (option: { name?: string } | null) => option?.name ?? '';

export const getOptionKey = (option: { id?: number } | null) => String(option?.id);
