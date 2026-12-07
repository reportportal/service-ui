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

import { delay } from 'redux-saga';
import { all, call, race, select, takeEvery } from 'redux-saga/effects';
import { isEmpty } from 'es-toolkit/compat';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils/fetch';
import { activeProjectKeySelector, userIdSelector } from 'controllers/user/selectors';

import { TMS_USER_SETTINGS_SYNC_TIME_LIMIT, UPDATE_TMS_USER_SETTINGS } from './constants';
import type { TmsUserSettingsRS, UpdateTmsUserSettingsAction } from './types';
import { applyTmsUserSettingsToStorage, getTmsUserSettingsToMigrate } from './utils';

function* isAnotherProjectActive(projectKey: string): Generator<unknown, boolean, unknown> {
  const activeProjectKey = (yield select(activeProjectKeySelector)) as string | undefined;

  return Boolean(activeProjectKey) && activeProjectKey !== projectKey;
}

/**
 * Loads the TMS list settings of the current user in the project and puts them into local
 * storage, where the lists read them. Local values that this browser never copied to the server
 * and that the server does not have yet are copied once (existing values from before the
 * server storage, or a setting that is stored on the server since a later release).
 * Never fails: without the server settings (older API, network error) the lists keep using
 * local storage.
 */
export function* syncTmsUserSettings(projectKey: string): Generator {
  try {
    const userId = (yield select(userIdSelector)) as string | number | undefined;

    if (!userId || !projectKey) {
      return;
    }

    const response = (yield call(fetch, URLS.tmsUserSettings(projectKey))) as TmsUserSettingsRS;

    if (yield call(isAnotherProjectActive, projectKey)) {
      return;
    }

    const serverSettings = response?.settings ?? {};
    const settingsToMigrate = getTmsUserSettingsToMigrate(userId, serverSettings);

    if (!isEmpty(settingsToMigrate)) {
      yield call(fetch, URLS.tmsUserSettings(projectKey), {
        method: 'put',
        data: { settings: settingsToMigrate },
      });

      // Another project may have become active and synced while the copy was being saved
      if (yield call(isAnotherProjectActive, projectKey)) {
        return;
      }
    }

    applyTmsUserSettingsToStorage(userId, { ...serverSettings, ...settingsToMigrate });
  } catch {
    // Server settings are optional: local storage stays the source.
  }
}

/**
 * syncTmsUserSettings that waits at most TMS_USER_SETTINGS_SYNC_TIME_LIMIT, so a slow settings
 * request does not hold back the project load. When the limit is reached the sync is cancelled
 * and the lists keep using local storage.
 */
export function* syncTmsUserSettingsWithinTimeLimit(projectKey: string): Generator {
  yield race({
    synced: call(syncTmsUserSettings, projectKey),
    timedOut: call(delay, TMS_USER_SETTINGS_SYNC_TIME_LIMIT),
  });
}

export function* updateTmsUserSettings({ payload }: UpdateTmsUserSettingsAction): Generator {
  try {
    yield call(fetch, URLS.tmsUserSettings(payload.projectKey), {
      method: 'put',
      data: { settings: payload.settings },
    });
  } catch {
    // Not retried: the value stays in local storage until the next sync replaces it with the
    // server value.
  }
}

function* watchUpdateTmsUserSettings() {
  yield takeEvery(UPDATE_TMS_USER_SETTINGS, updateTmsUserSettings);
}

export function* tmsUserSettingsSagas() {
  yield all([watchUpdateTmsUserSettings()]);
}
