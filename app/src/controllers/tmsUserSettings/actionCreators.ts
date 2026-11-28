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

import { UPDATE_TMS_USER_SETTINGS } from './constants';
import type { TmsUserSettings, UpdateTmsUserSettingsAction } from './types';

/**
 * Saves TMS list settings of the current user in the project on the server. Dispatched for every
 * updateStorageItem of a listed key (see sendChangedTmsUserSettings); local storage is already
 * updated then.
 */
export const updateTmsUserSettingsAction = (
  projectKey: string,
  settings: TmsUserSettings,
): UpdateTmsUserSettingsAction => ({
  type: UPDATE_TMS_USER_SETTINGS,
  payload: { projectKey, settings },
});
