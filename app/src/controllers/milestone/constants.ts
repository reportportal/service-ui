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

import { Page } from 'types/common';

export const GET_MILESTONES = 'getMilestones' as const;
export const MILESTONES_NAMESPACE = 'milestones' as const;

/** URL query key of the Milestones page search (same key as the Manual Launches search). */
export const MILESTONES_SEARCH_QUERY_KEY = 'searchQuery' as const;
/** Matches the Milestone name or the name of any of its Test Plans (service-api). */
export const MILESTONES_SEARCH_FILTER = 'filter.cnt.nameOrTestPlanName' as const;

export const defaultMilestoneQueryParams = {
  sort: 'startDate,desc',
  limit: 20,
  offset: 0,
};

/**
 * Sort sent with the Milestones list: unfinished Milestones first, Completed ones at the end,
 * each group newest start date first. `completed` is a service-api sort criterion.
 */
export const MILESTONES_LIST_SORT = ['completed,asc', defaultMilestoneQueryParams.sort];

export enum MilestoneType {
  RELEASE = 'RELEASE',
  SPRINT = 'SPRINT',
  PLAN = 'PLAN',
  FEATURE = 'FEATURE',
  OTHER = 'OTHER',
}

export enum MilestoneStatus {
  SCHEDULED = 'SCHEDULED',
  TESTING = 'TESTING',
  COMPLETED = 'COMPLETED',
}

export type TmsMilestoneType = `${MilestoneType}`;
export type TmsMilestoneStatus = `${MilestoneStatus}`;

export type TmsTestPlanInMilestoneRS = {
  id: number;
  displayId: string;
  name: string;
  description?: string;
  milestoneId?: number;
  attributes?: {
    id: number;
    key: string;
    value: string;
  }[];
  executionStatistic: {
    covered: number;
    total: number;
  };
};

export type TmsMilestoneRS = {
  id: number;
  displayId: string;
  name: string;
  type: TmsMilestoneType;
  status: TmsMilestoneStatus;
  /** UTC midnight of a calendar date; null when the milestone was started/completed without one. */
  startDate: string | null;
  endDate: string | null;
  /** Automatic status options; absent in responses of older API versions. */
  autoStartOnStartDate?: boolean;
  autoStartOnFirstExecution?: boolean;
  autoCompleteAfterDeadline?: boolean;
  testPlans: TmsTestPlanInMilestoneRS[];
};

export type TmsMilestonePageRS = {
  content: TmsMilestoneRS[];
  page: Page;
};

/** POST body: server assigns `displayId`. */
export type CreateMilestonePayload = Omit<TmsMilestoneRS, 'id' | 'testPlans' | 'displayId'>;
