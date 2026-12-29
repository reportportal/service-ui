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

import { buffers, delay, eventChannel, type Channel, type Task } from 'redux-saga';
import { all, call, cancel, fork, put, race, select, take, takeEvery } from 'redux-saga/effects';
import { isEmpty } from 'es-toolkit/compat';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils/fetch';
import { addStorageItemUpdateListener } from 'common/utils/storageUtils';
import { activeProjectKeySelector, userIdSelector } from 'controllers/user/selectors';

import { updateTmsUserSettingsAction } from './actionCreators';
import {
  FLUSH_PENDING_TMS_USER_SETTINGS,
  TMS_USER_SETTINGS_SAVE_DELAY,
  TMS_USER_SETTINGS_SYNC_TIME_LIMIT,
  UPDATE_TMS_USER_SETTINGS,
} from './constants';
import type {
  ChangedTmsUserSettings,
  LocalTmsUserSettingsEvent,
  StorageItemUpdate,
  TmsUserSettings,
  TmsUserSettingsRS,
  UpdateTmsUserSettingsAction,
} from './types';
import {
  applyTmsUserSettingsToStorage,
  getChangedTmsUserSettings,
  getTmsUserSettingsToMigrate,
  getUserSettingsKey,
  splitTmsUserSettings,
  USER_SETTINGS_KEY_SUFFIX,
} from './utils';
import {
  addUnsavedTmsUserSettings,
  getUnsavedTmsUserSettings,
  removeSavedTmsUserSettings,
} from './unsavedTmsUserSettings';

function* isAnotherProjectActive(projectKey: string): Generator<unknown, boolean, unknown> {
  const activeProjectKey = (yield select(activeProjectKeySelector)) as string | undefined;

  return Boolean(activeProjectKey) && activeProjectKey !== projectKey;
}

/**
 * Loads the TMS list settings of the current user in the project and puts them into local
 * storage, where the lists read them. Local values that this browser never copied to the server
 * and that the server does not have yet are copied once (existing values from before the
 * server storage, or a setting that is stored on the server since a later release).
 * Local changes the server has not confirmed yet (waiting, in flight or failed) win over the
 * fetched values and are sent again.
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

    // Per-launch and per-test-plan keys can exceed the number of keys the API takes at once.
    // Every part goes to this project's URL. When another project becomes active between parts,
    // the copy stops; nothing is marked as copied, so the next sync of this project sends the rest.
    for (const settings of splitTmsUserSettings(settingsToMigrate)) {
      if (yield call(isAnotherProjectActive, projectKey)) {
        return;
      }

      yield call(fetch, URLS.tmsUserSettings(projectKey), {
        method: 'put',
        data: { settings },
      });
    }

    // Another project may have become active and synced while the copy was being saved
    if (!isEmpty(settingsToMigrate) && (yield call(isAnotherProjectActive, projectKey))) {
      return;
    }

    const unsavedSettings = getUnsavedTmsUserSettings(projectKey);

    applyTmsUserSettingsToStorage(userId, {
      ...serverSettings,
      ...settingsToMigrate,
      ...unsavedSettings,
    });

    if (!isEmpty(unsavedSettings)) {
      yield put(updateTmsUserSettingsAction(projectKey, unsavedSettings));
    }
  } catch (error) {
    // Server settings are optional: local storage stays the source.
    console.warn(`TMS list settings of project "${projectKey}" were not synced:`, error);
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

let pendingSync: Promise<void> | null = null;

/** The running sync of TMS list settings: resolved when it ends in any way, null when none runs. */
export const getPendingTmsUserSettingsSync = (): Promise<void> | null => pendingSync;

/**
 * syncTmsUserSettingsWithinTimeLimit for a project that loads. Local storage holds the values of
 * the project after it, so the TMS pages are not opened while it runs; other pages do not wait.
 */
export function* syncTmsUserSettingsInBackground(projectKey: string): Generator {
  let finish: () => void = () => {};
  const currentSync = new Promise<void>((resolve) => {
    finish = resolve;
  });

  pendingSync = currentSync;

  try {
    yield call(syncTmsUserSettingsWithinTimeLimit, projectKey);
  } finally {
    // a newer project may have started its own sync
    if (pendingSync === currentSync) {
      pendingSync = null;
    }
    finish();
  }
}

export function* updateTmsUserSettings({ payload }: UpdateTmsUserSettingsAction): Generator {
  try {
    yield call(fetch, URLS.tmsUserSettings(payload.projectKey), {
      method: 'put',
      data: { settings: payload.settings },
    });
    removeSavedTmsUserSettings(payload.projectKey, payload.settings);
  } catch (error) {
    // The change stays unsaved: the next sync of the project keeps it and sends it again.
    console.error(
      `TMS list settings ${Object.keys(payload.settings).join(', ')} of project "${payload.projectKey}" were not saved:`,
      error,
    );
  }
}

/**
 * The TMS list settings that an updateStorageItem of the current user's settings changed, with the
 * active project, or null. Only writes made in this tab arrive here: the server sync writes with
 * setStorageItem and changes from other tabs come as storage events, so nothing is sent back in a
 * loop.
 */
export function* collectChangedTmsUserSettings({
  key,
  value,
  previousItem,
}: StorageItemUpdate): Generator<unknown, ChangedTmsUserSettings | null, unknown> {
  const userId = (yield select(userIdSelector)) as string | number | undefined;
  const projectKey = (yield select(activeProjectKeySelector)) as string | undefined;

  if (!userId || !projectKey || key !== getUserSettingsKey(userId)) {
    return null;
  }

  const settings: TmsUserSettings = getChangedTmsUserSettings(value, previousItem);

  return isEmpty(settings) ? null : { projectKey, settings };
}

/**
 * updateStorageItem calls of the user settings entries, and FLUSH_PENDING_TMS_USER_SETTINGS when
 * the page is hidden. Updates are emitted after the current call stack: some reducers write local
 * storage, and the store must not be read while a reducer runs.
 */
export const createStorageItemUpdateChannel = (): Channel<LocalTmsUserSettingsEvent> =>
  eventChannel<LocalTmsUserSettingsEvent>((emit) => {
    const removeListener = addStorageItemUpdateListener(
      (key: string, value: TmsUserSettings, previousItem: TmsUserSettings) => {
        if (key.endsWith(USER_SETTINGS_KEY_SUFFIX)) {
          void Promise.resolve().then(() => emit({ key, value, previousItem }));
        }
      },
    );
    const handlePageHide = () => emit(FLUSH_PENDING_TMS_USER_SETTINGS);

    window.addEventListener('pagehide', handlePageHide);

    return () => {
      removeListener();
      window.removeEventListener('pagehide', handlePageHide);
    };
  }, buffers.expanding());

/**
 * Sends local changes of TMS list settings to the server. A burst of changes (e.g. resizing the
 * folder tree with the keyboard) is sent as one update per project after
 * TMS_USER_SETTINGS_SAVE_DELAY, the last value of each key wins. Pending changes are sent at once
 * when the page is hidden.
 */
export function* watchLocalTmsUserSettingsChanges(): Generator {
  const channel = (yield call(
    createStorageItemUpdateChannel,
  )) as Channel<LocalTmsUserSettingsEvent>;
  let pending: Record<string, TmsUserSettings> = {};
  let delayedFlush: Task | null = null;

  function* flushPending(): Generator {
    const settingsByProject = pending;

    pending = {};

    for (const [projectKey, settings] of Object.entries(settingsByProject)) {
      yield put(updateTmsUserSettingsAction(projectKey, settings));
    }
  }

  function* flushAfterDelay(): Generator {
    yield call(delay, TMS_USER_SETTINGS_SAVE_DELAY);
    yield call(flushPending);
  }

  while (true) {
    const event = (yield take(channel)) as LocalTmsUserSettingsEvent;

    if (delayedFlush) {
      yield cancel(delayedFlush);
      delayedFlush = null;
    }

    if (event === FLUSH_PENDING_TMS_USER_SETTINGS) {
      yield call(flushPending);
    } else {
      const changed = (yield call(
        collectChangedTmsUserSettings,
        event,
      )) as ChangedTmsUserSettings | null;

      if (changed) {
        addUnsavedTmsUserSettings(changed.projectKey, changed.settings);
        pending = {
          ...pending,
          [changed.projectKey]: { ...pending[changed.projectKey], ...changed.settings },
        };
      }

      if (!isEmpty(pending)) {
        delayedFlush = (yield fork(flushAfterDelay)) as Task;
      }
    }
  }
}

function* watchUpdateTmsUserSettings() {
  yield takeEvery(UPDATE_TMS_USER_SETTINGS, updateTmsUserSettings);
}

export function* tmsUserSettingsSagas() {
  yield all([watchUpdateTmsUserSettings(), watchLocalTmsUserSettingsChanges()]);
}
