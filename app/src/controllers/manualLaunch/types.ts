/*
 * Copyright 2025 EPAM Systems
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

import { Launch, ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';
import { hasPayloadProps } from 'controllers/utils/types';

import {
  TOGGLE_MANUAL_LAUNCH_FOLDER_EXPANSION,
  EXPAND_MANUAL_LAUNCH_FOLDERS_TO_LEVEL,
  SET_MANUAL_LAUNCH_EXPANDED_FOLDER_IDS,
} from './constants';

// Action parameter types
export interface GetManualLaunchesParams {
  offset?: string | number;
  limit?: string | number;
  searchQuery?: string;
  filterStatuses?: string[];
  filterCompletion?: string;
  filterRetentionPolicy?: string;
  filterStartTimeFrom?: number;
  filterEndTimeTo?: number;
  filterTestPlan?: string;
  filterCompositeAttribute?: string;
}

export interface GetManualLaunchParams {
  launchId: string | number;
  // Reload from the server even if the launch is already in the store, keeping the page shown.
  force?: boolean;
}

export interface GetManualLaunchFoldersParams {
  launchId: string | number;
  // Reload without the loading state, keeping the current tree and table shown.
  silent?: boolean;
  filterPriorities?: string;
  filterTags?: string;
  statusFilter?: string;
}

export interface GetManualLaunchTestCaseExecutionsParams {
  launchId: string | number;
  offset?: string | number;
  limit?: string | number;
  folderId?: string | number;
  searchQuery?: string;
  statusFilter?: string;
  filterPriorities?: string;
  filterTags?: string;
}

export interface GetManualLaunchFilteredFoldersParams {
  launchId: string | number;
  searchQuery: string;
  filterPriorities?: string;
  filterTags?: string;
  statusFilter?: string;
}

export interface GetManualLaunchExecutionParams {
  launchId: string | number;
  executionId: string | number;
  // Background reload: keep the page shown instead of switching it to the loader.
  silent?: boolean;
}

export interface ManualLaunchExecutionActionKey {
  projectKey: string;
  launchId: string | number;
  executionId: string | number;
}

export interface UpdateManualLaunchExecutionStatusParams extends ManualLaunchExecutionActionKey {
  status: string;
  comment?: string;
  postIssueToBts?: boolean;
  attachments?: File[];
  removedServerAttachmentIds?: Array<string | number>;
  clearExecutionCommentAndBts?: boolean;
  preserveExistingCommentIfFormSkipped?: boolean;
  onSuccess?: () => void;
  onFinally?: () => void;
}

export interface UpdateManualLaunchExecutionCommentParams extends ManualLaunchExecutionActionKey {
  executionStatus: string;
  comment: string;
  existingAttachments: Attachment[];
  newFiles: File[];
  removedAttachmentIds: Array<string | number>;
  btsTickets?: BtsTicket[];
  // Adding or deleting an attachment saves silently: the file list itself shows the result.
  skipSuccessNotification?: boolean;
  onSuccess?: () => void;
  onFinally?: () => void;
}

export interface ManualLaunchState {
  data: {
    content: Launch[] | null;
    page: Page | null;
  };
  isLoading?: boolean;
  loadFailed?: boolean;
  activeManualLaunch?: Launch | null;
  isLoadingActive?: boolean;
  activeLoadFailed?: boolean;
}

export interface ManualLaunchFoldersState {
  data: {
    content: ManualLaunchFolder[];
    page: Page | null;
  } | null;
  isLoading?: boolean;
  expandedFolderIds?: number[];
  filteredFolders?: ManualLaunchFolder[];
  isLoadingFilteredFolders?: boolean;
}

export interface ManualLaunchTestCaseExecutionsState {
  data: {
    content: TestCaseExecution[];
    page: Page | null;
  } | null;
  isLoading?: boolean;
}

export interface ActiveManualLaunchExecutionState {
  data: TestCaseExecution | null;
  isLoading?: boolean;
}

// API Response types
export interface ManualLaunchFolder {
  id: number;
  name: string;
  countOfTestCases: number;
  parentFolderId: number | null;
}

// Action parameter types for folder expansion
export interface ToggleManualLaunchFolderExpansionParams {
  folderId: number;
  folders: ManualLaunchFolder[];
}

export interface SetManualLaunchExpandedFolderIdsParams {
  folderIds: number[];
}

export type ExpandedFolderIdsAction =
  | {
      type: typeof TOGGLE_MANUAL_LAUNCH_FOLDER_EXPANSION;
      payload: ToggleManualLaunchFolderExpansionParams;
    }
  | {
      type: typeof EXPAND_MANUAL_LAUNCH_FOLDERS_TO_LEVEL;
      payload: ToggleManualLaunchFolderExpansionParams;
    }
  | {
      type: typeof SET_MANUAL_LAUNCH_EXPANDED_FOLDER_IDS;
      payload: SetManualLaunchExpandedFolderIdsParams;
    }
  | { type: string };

export interface ManualLaunchFoldersResponse {
  content: ManualLaunchFolder[];
  page: Page;
}

export interface Attachment {
  id: string | number;
  fileName: string;
  fileType: string;
  fileSize: number;
}

export interface BtsTicket {
  btsProject: string;
  btsUrl: string;
  pluginName: string;
  ticketId: string;
  url: string;
}

export interface ExecutionComment {
  comment?: string;
  attachments?: Attachment[];
}

export interface TestFolder {
  id: number;
  name?: string;
  testItemId?: number; // Reference to link folder with test case executions
}

export interface Attribute {
  id: number;
  key: string;
  value?: string;
}

export interface Preconditions {
  value: string;
  attachments?: Attachment[];
}

export interface ManualScenarioStep {
  id: number;
  instructions: string;
  expectedResult: string;
  attachments?: Attachment[];
}

export type ManualScenarioType = 'STEPS' | 'TEXT';

export interface ManualScenarioRequirement {
  id: string;
  value: string;
}

export interface ManualScenario {
  id: number;
  executionEstimationTime: number | null;
  linkToRequirements?: string;
  requirements?: ManualScenarioRequirement[];
  preconditions?: Preconditions;
  attributes?: Attribute[];
  manualScenarioType: ManualScenarioType;
  steps?: ManualScenarioStep[];
  instructions?: string;
  expectedResult?: string;
  attachments?: Attachment[];
}

export interface TestCaseExecution {
  id: number;
  executionStatus: ExecutionStatus;
  btsTickets?: BtsTicket[];
  executionComment?: ExecutionComment;
  startedAt?: number;
  finishedAt?: number;
  duration?: number;
  testCaseVersionId?: number;
  testItemId?: number;
  testCaseId: number;
  testCaseDisplayId: string;
  testCaseName: string;
  testCaseDescription?: string;
  testCasePriority?: string;
  testFolder?: TestFolder;
  manualScenario?: ManualScenario;
  attributes?: Attribute[];
}

export interface TestCaseExecutionsResponse {
  content: TestCaseExecution[];
  page: Page;
}

// Type guards
export const hasFolderExpansionPayload = (action: {
  type: string;
  payload?: unknown;
}): action is { type: string; payload: ToggleManualLaunchFolderExpansionParams } =>
  hasPayloadProps<ToggleManualLaunchFolderExpansionParams>(action, ['folderId', 'folders']);

export const hasSetExpandedFolderIdsPayload = (action: {
  type: string;
  payload?: unknown;
}): action is { type: string; payload: SetManualLaunchExpandedFolderIdsParams } =>
  hasPayloadProps<SetManualLaunchExpandedFolderIdsParams>(action, ['folderIds']);
