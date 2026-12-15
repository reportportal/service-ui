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

import { FLUSH_PENDING_TMS_USER_SETTINGS, UPDATE_TMS_USER_SETTINGS } from './constants';

export type TmsUserSettings = Record<string, unknown>;

export interface TmsUserSettingsRS {
  settings: TmsUserSettings;
}

export interface UpdateTmsUserSettingsAction {
  type: typeof UPDATE_TMS_USER_SETTINGS;
  payload: {
    projectKey: string;
    settings: TmsUserSettings;
  };
}

/** An updateStorageItem call: the key, the given fields and the item before the update. */
export interface StorageItemUpdate {
  key: string;
  value: TmsUserSettings;
  previousItem: TmsUserSettings;
}

export type LocalTmsUserSettingsEvent = StorageItemUpdate | typeof FLUSH_PENDING_TMS_USER_SETTINGS;

export interface ChangedTmsUserSettings {
  projectKey: string;
  settings: TmsUserSettings;
}
