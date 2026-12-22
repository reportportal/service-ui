/*
 * Copyright 2019 EPAM Systems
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

import { DEFAULT_LOGS_SIZE, DEFAULT_FAILED_ITEM_TAB } from 'common/constants/logsSettings';

export const FETCH_USER = 'FETCH_USER';
export const FETCH_USER_INFO = 'FETCH_USER_INFO';
export const FETCH_USER_ERROR = 'fetchUserError';
export const FETCH_USER_SUCCESS = 'fetchUserSuccess';
export const ACTIVITY_TIMESTAMP = 'activityTimestamp';
export const SET_ACTIVE_PROJECT = 'setActiveProject';
export const SET_ACTIVE_PROJECT_KEY = 'setActiveProjectKey';
export const SET_START_TIME_FORMAT = 'setStartTimeFormat';
export const SET_LOG_TIME_FORMAT = 'setLogTimeFormat';
export const SET_PHOTO_TIME_STAMP = 'setPhotoTimeStamp';
export const START_TIME_FORMAT_RELATIVE = 'relative';
export const START_TIME_FORMAT_ABSOLUTE = 'absolute';
export const LOG_TIME_FORMAT_ABSOLUTE = 'absolute';
export const LOG_TIME_FORMAT_EXTENDED = 'extended';

export const SETTINGS_INITIAL_STATE = {
  startTimeFormat: START_TIME_FORMAT_RELATIVE,
  logTimeFormat: START_TIME_FORMAT_ABSOLUTE,
  photoTimeStamp: Date.now(),
};

export const ASSIGN_TO_PROJECT = 'assignToProject';
export const ASSIGN_TO_PROJECT_SUCCESS = 'assignToProjectSuccess';
export const ASSIGN_TO_PROJECT_ERROR = 'assignToProjectError';

export const FETCH_API_KEYS = 'fetchApiKeys';
export const SET_API_KEYS = 'setApiKeys';
export const ADD_API_KEY = 'addApiKey';
export const ADD_API_KEY_SUCCESS = 'addApiKeySuccess';
export const DELETE_API_KEY = 'deleteApiKey';
export const DELETE_API_KEY_SUCCESS = 'deleteApiKeySuccess';
export const DELETE_USER_ACCOUNT = 'deleteUserAccount';
export const UPDATE_USER_INFO = 'updateUserInfo';

export const SET_ACTIVE_PROJECT_SETTINGS = 'setActiveProjectSettings';
export const UPDATE_ACTIVE_PROJECT_SETTINGS = 'updateActiveProjectSettings';
export const SET_NO_LOGS_COLLAPSING = 'setNoLogsCollapsing';
export const SET_LOGS_PAGINATION_ENABLED = 'setLogsPaginationEnabled';
export const SET_LOGS_SIZE = 'setLogsSize';
export const SET_LOGS_FULL_WIDTH_MODE = 'setLogsFullWidthMode';
export const SET_LOGS_COLORIZED_BACKGROUND = 'setLogsColorizedBackground';
export const SET_FAILED_ITEM_TAB = 'setFailedItemTab';
export const SET_LAUNCH_EXPORT_INCLUDE_ATTACHMENTS = 'setLaunchExportIncludeAttachments';
export const SET_LAUNCH_EXPORT_FLAT_ATTACHMENTS = 'setLaunchExportFlatAttachments';

export const NO_LOGS_COLLAPSING_KEY = 'noLogsCollapsing';
export const LOGS_PAGINATION_ENABLED_KEY = 'logsPaginationEnabled';
export const LOGS_SIZE_KEY = 'logsSize';
export const LOGS_FULL_WIDTH_MODE_KEY = 'logsFullWidthMode';
export const LOGS_COLORIZED_BACKGROUND_KEY = 'logsColorizedBackground';
export const FAILED_ITEM_TAB_KEY = 'failedItemTab';
export const LOG_TIME_FORMAT_STORAGE_KEY = 'logTimeFormat';
export const LAUNCH_EXPORT_INCLUDE_ATTACHMENTS_KEY = 'launchExportIncludeAttachments';
export const LAUNCH_EXPORT_FLAT_ATTACHMENTS_KEY = 'launchExportFlatAttachments';

export const ACTIVE_PROJECT_SETTINGS_INITIAL_STATE = {
  [NO_LOGS_COLLAPSING_KEY]: false,
  [LOGS_PAGINATION_ENABLED_KEY]: true,
  [LOGS_SIZE_KEY]: DEFAULT_LOGS_SIZE,
  [LOGS_FULL_WIDTH_MODE_KEY]: false,
  [LOGS_COLORIZED_BACKGROUND_KEY]: false,
  [FAILED_ITEM_TAB_KEY]: DEFAULT_FAILED_ITEM_TAB,
  [LAUNCH_EXPORT_INCLUDE_ATTACHMENTS_KEY]: false,
  [LAUNCH_EXPORT_FLAT_ATTACHMENTS_KEY]: false,
};
