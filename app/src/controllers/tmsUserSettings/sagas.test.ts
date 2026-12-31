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

import { runSaga, type Task } from 'redux-saga';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils/fetch';
import { setStorageItem, updateStorageItem } from 'common/utils/storageUtils';

import {
  TMS_USER_SETTINGS_KEYS,
  TMS_USER_SETTINGS_KEY_PREFIXES,
  TMS_USER_SETTINGS_MIGRATED_KEY,
  TMS_USER_SETTINGS_SAVE_DELAY,
  TMS_USER_SETTINGS_SYNC_TIME_LIMIT,
} from './constants';
import { updateTmsUserSettingsAction } from './actionCreators';
import {
  collectChangedTmsUserSettings,
  getPendingTmsUserSettingsSync,
  syncTmsUserSettings,
  syncTmsUserSettingsInBackground,
  syncTmsUserSettingsWithinTimeLimit,
  tmsUserSettingsSagas,
  updateTmsUserSettings,
} from './sagas';
import {
  addUnsavedTmsUserSettings,
  getUnsavedTmsUserSettings,
  resetUnsavedTmsUserSettings,
} from './unsavedTmsUserSettings';

jest.mock('common/utils/fetch', () => ({
  fetch: jest.fn(),
}));

const fetchMock = fetch as unknown as jest.Mock;
const getPutCalls = () =>
  (fetchMock.mock.calls as [string, { method?: string; data?: { settings: object } }?][]).filter(
    ([, options]) => options?.method === 'put',
  );
const USER_ID = 7;
const PROJECT_KEY = 'project_a';
const SETTINGS_KEY = `${USER_ID}_settings`;
const MIGRATED = [...TMS_USER_SETTINGS_KEYS, ...TMS_USER_SETTINGS_KEY_PREFIXES];
const state = { user: { info: { userId: USER_ID }, activeProjectKey: PROJECT_KEY } };

const readSettings = () =>
  JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Record<string, unknown>;

const runSync = (projectKey = PROJECT_KEY, rootState: object = state) =>
  runSaga({ dispatch: () => {}, getState: () => rootState }, syncTmsUserSettings, projectKey).done;

describe('controllers/tmsUserSettings/sagas', () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    resetUnsavedTmsUserSettings();
  });

  test('puts the server settings of the project into local storage', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({
        testCaseListPageSize: 20,
        milestonesPageSize: 20,
        lastPath: '/x',
        [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED,
      }),
    );
    fetchMock.mockResolvedValue({ settings: { testCaseListPageSize: 50 } });

    await runSync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(URLS.tmsUserSettings(PROJECT_KEY));
    expect(readSettings()).toEqual({
      testCaseListPageSize: 50,
      lastPath: '/x',
      [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED,
    });
  });

  test('copies local values to the server once when the server has none', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ testCaseListPageSize: 50, lastPath: '/x' }),
    );
    fetchMock.mockResolvedValueOnce({ settings: {} }).mockResolvedValueOnce({});

    await runSync();

    expect(fetchMock).toHaveBeenNthCalledWith(2, URLS.tmsUserSettings(PROJECT_KEY), {
      method: 'put',
      data: { settings: { testCaseListPageSize: 50 } },
    });
    expect(readSettings()).toEqual({
      testCaseListPageSize: 50,
      lastPath: '/x',
      [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED,
    });
  });

  test('after the first copy, a project without server settings uses the defaults', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ testCaseListPageSize: 50, [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED }),
    );
    fetchMock.mockResolvedValue({ settings: {} });

    await runSync();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(readSettings()).toEqual({ [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED });
  });

  test('copies only the local values the server lacks before the first sync', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify({ testCaseListPageSize: 20, milestonesPageSize: 20 }),
    );
    fetchMock
      .mockResolvedValueOnce({ settings: { testCaseListPageSize: 50 } })
      .mockResolvedValueOnce({});

    await runSync();

    expect(fetchMock).toHaveBeenNthCalledWith(2, URLS.tmsUserSettings(PROJECT_KEY), {
      method: 'put',
      data: { settings: { milestonesPageSize: 20 } },
    });
    expect(readSettings()).toEqual({
      testCaseListPageSize: 50,
      milestonesPageSize: 20,
      [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED,
    });
  });

  test('keeps local storage when the server settings cannot be loaded', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ testCaseListPageSize: 50 }));
    fetchMock.mockRejectedValue(new Error('Not Found'));

    await runSync();

    expect(readSettings()).toEqual({ testCaseListPageSize: 50 });
  });

  test('ignores the response when another project became active meanwhile', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ testCaseListPageSize: 50 }));
    fetchMock.mockResolvedValue({ settings: { testCaseListPageSize: 100 } });

    await runSync(PROJECT_KEY, {
      user: { info: { userId: USER_ID }, activeProjectKey: 'project_b' },
    });

    expect(readSettings()).toEqual({ testCaseListPageSize: 50 });
  });

  test('ignores the server settings when another project became active while the copy was saved', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ testCaseListPageSize: 50 }));
    const rootState = { user: { info: { userId: USER_ID }, activeProjectKey: PROJECT_KEY } };

    fetchMock.mockResolvedValueOnce({ settings: {} }).mockImplementationOnce(() => {
      rootState.user.activeProjectKey = 'project_b';

      return Promise.resolve({});
    });

    await runSync(PROJECT_KEY, rootState);

    expect(fetchMock).toHaveBeenNthCalledWith(2, URLS.tmsUserSettings(PROJECT_KEY), {
      method: 'put',
      data: { settings: { testCaseListPageSize: 50 } },
    });
    expect(readSettings()).toEqual({ testCaseListPageSize: 50 });
  });

  test('stops copying when another project becomes active between two parts of the copy', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(
        Object.fromEntries(
          Array.from({ length: 60 }, (_, index) => [
            `manualLaunchFolderTreeViewMode_${index}`,
            'flat',
          ]),
        ),
      ),
    );
    const rootState = { user: { info: { userId: USER_ID }, activeProjectKey: PROJECT_KEY } };

    fetchMock.mockResolvedValueOnce({ settings: {} }).mockImplementationOnce(() => {
      rootState.user.activeProjectKey = 'project_b';

      return Promise.resolve({});
    });

    await runSync(PROJECT_KEY, rootState);

    const putCalls = getPutCalls();
    expect(putCalls).toHaveLength(1);
    expect(putCalls[0][0]).toBe(URLS.tmsUserSettings(PROJECT_KEY));
    expect(readSettings()).not.toHaveProperty(TMS_USER_SETTINGS_MIGRATED_KEY);
  });

  test('a failed save is logged with the project and the keys', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error('network'));

    await runSaga(
      { dispatch: () => {}, getState: () => state },
      updateTmsUserSettings,
      updateTmsUserSettingsAction(PROJECT_KEY, { testCaseListPageSize: 100 }),
    ).done;

    expect(consoleError).toHaveBeenCalledWith(
      expect.stringContaining(`testCaseListPageSize of project "${PROJECT_KEY}"`),
      expect.any(Error),
    );
    consoleError.mockRestore();
  });

  describe('syncTmsUserSettingsWithinTimeLimit', () => {
    const runSyncWithinTimeLimit = () =>
      runSaga(
        { dispatch: () => {}, getState: () => state },
        syncTmsUserSettingsWithinTimeLimit,
        PROJECT_KEY,
      ).done;

    afterEach(() => {
      jest.useRealTimers();
    });

    test('applies the server settings that arrive within the limit', async () => {
      fetchMock.mockResolvedValue({ settings: { testCaseListPageSize: 50 } });

      await runSyncWithinTimeLimit();

      expect(readSettings()).toEqual({
        testCaseListPageSize: 50,
        [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED,
      });
    });

    test('stops waiting at the limit and keeps local storage', async () => {
      jest.useFakeTimers();
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ testCaseListPageSize: 20 }));
      let respond: (value: unknown) => void = () => {};
      fetchMock.mockReturnValue(
        new Promise((resolve) => {
          respond = resolve;
        }),
      );
      let isDone = false;
      const done = runSyncWithinTimeLimit().then(() => {
        isDone = true;
      });

      jest.advanceTimersByTime(TMS_USER_SETTINGS_SYNC_TIME_LIMIT - 1);
      await Promise.resolve();
      expect(isDone).toBe(false);

      jest.advanceTimersByTime(1);
      await done;
      respond({ settings: { testCaseListPageSize: 100 } });
      await Promise.resolve();

      expect(readSettings()).toEqual({ testCaseListPageSize: 20 });
    });
  });

  describe('syncTmsUserSettingsInBackground', () => {
    const startSync = () =>
      runSaga(
        { dispatch: () => {}, getState: () => state },
        syncTmsUserSettingsInBackground,
        PROJECT_KEY,
      );

    test('is pending until the settings are in local storage', async () => {
      fetchMock.mockResolvedValue({ settings: { testCaseListPageSize: 50 } });
      startSync();
      const pendingSync = getPendingTmsUserSettingsSync();
      expect(pendingSync).not.toBeNull();

      await pendingSync;

      expect(readSettings().testCaseListPageSize).toBe(50);
      expect(getPendingTmsUserSettingsSync()).toBeNull();
    });

    test('is not pending after it is cancelled', async () => {
      fetchMock.mockReturnValue(new Promise(() => {}));
      const task = startSync();
      const pendingSync = getPendingTmsUserSettingsSync();

      task.cancel();
      await pendingSync;

      expect(getPendingTmsUserSettingsSync()).toBeNull();
    });
  });

  test('updateTmsUserSettings sends the changed keys to the server', async () => {
    fetchMock.mockResolvedValue({});

    await runSaga(
      { dispatch: () => {}, getState: () => state },
      updateTmsUserSettings,
      updateTmsUserSettingsAction(PROJECT_KEY, { testCaseListPageSize: 100 }),
    ).done;

    expect(fetchMock).toHaveBeenCalledWith(URLS.tmsUserSettings(PROJECT_KEY), {
      method: 'put',
      data: { settings: { testCaseListPageSize: 100 } },
    });
  });

  describe('local changes the server has not saved yet', () => {
    const runUpdate = (settings: Record<string, unknown>) =>
      runSaga(
        { dispatch: () => {}, getState: () => state },
        updateTmsUserSettings,
        updateTmsUserSettingsAction(PROJECT_KEY, settings),
      ).done;

    test('a sync keeps an unsaved local value over the server value and sends it again', async () => {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ testCaseListPageSize: 50, [TMS_USER_SETTINGS_MIGRATED_KEY]: MIGRATED }),
      );
      addUnsavedTmsUserSettings(PROJECT_KEY, { testCaseListPageSize: 50 });
      fetchMock.mockResolvedValue({ settings: { testCaseListPageSize: 20 } });
      const dispatched: unknown[] = [];

      await runSaga(
        { dispatch: (action) => dispatched.push(action), getState: () => state },
        syncTmsUserSettings,
        PROJECT_KEY,
      ).done;

      expect(readSettings().testCaseListPageSize).toBe(50);
      expect(dispatched).toEqual([
        updateTmsUserSettingsAction(PROJECT_KEY, { testCaseListPageSize: 50 }),
      ]);
    });

    test('a failed save stays unsaved and a successful one is forgotten', async () => {
      const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
      addUnsavedTmsUserSettings(PROJECT_KEY, { testCaseListPageSize: 50 });
      fetchMock.mockRejectedValueOnce(new Error('network'));

      await runUpdate({ testCaseListPageSize: 50 });

      expect(getUnsavedTmsUserSettings(PROJECT_KEY)).toEqual({ testCaseListPageSize: 50 });

      fetchMock.mockResolvedValueOnce({});
      await runUpdate({ testCaseListPageSize: 50 });

      expect(getUnsavedTmsUserSettings(PROJECT_KEY)).toEqual({});
      consoleError.mockRestore();
    });

    test('a save does not forget a value that changed again while it was sent', async () => {
      addUnsavedTmsUserSettings(PROJECT_KEY, { testCaseListPageSize: 50 });
      addUnsavedTmsUserSettings(PROJECT_KEY, { testCaseListPageSize: 100 });
      fetchMock.mockResolvedValue({});

      await runUpdate({ testCaseListPageSize: 50 });

      expect(getUnsavedTmsUserSettings(PROJECT_KEY)).toEqual({ testCaseListPageSize: 100 });
    });
  });

  test('copies many per-launch values in parts the API accepts', async () => {
    localStorage.setItem(
      SETTINGS_KEY,
      JSON.stringify(
        Object.fromEntries(
          Array.from({ length: 60 }, (_, index) => [
            `manualLaunchFolderTreeViewMode_${index}`,
            'flat',
          ]),
        ),
      ),
    );
    fetchMock.mockResolvedValueOnce({ settings: {} }).mockResolvedValue({});

    await runSync();

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(
      getPutCalls().map(([, options]) => Object.keys(options?.data?.settings ?? {}).length),
    ).toEqual([50, 10]);
  });

  test('a repeated sync with the same server settings does not write again', async () => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify({ lastPath: '/x' }));
    fetchMock.mockResolvedValue({
      settings: {
        testCaseListSorting: { field: 'name', direction: 'ASC' },
        tmsFolderTreeWidth: 480,
      },
    });

    await runSync();
    const setItem = jest.spyOn(Storage.prototype, 'setItem');
    await runSync();

    // Every write of a changed value is a storage event in the other tabs
    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });

  describe('sending local changes', () => {
    const runCollect = (key: string, value: object, previousItem: object, rootState = state) =>
      runSaga({ dispatch: () => {}, getState: () => rootState }, collectChangedTmsUserSettings, {
        key,
        value,
        previousItem,
      }).done as Promise<unknown>;

    // A store: actions put by the sagas reach their own takers
    const runSagas = (getState: () => object = () => state): Task => {
      const subscribers = new Set<(action: unknown) => void>();

      return runSaga(
        {
          subscribe: (callback: (action: unknown) => void) => {
            subscribers.add(callback);

            return () => subscribers.delete(callback);
          },
          dispatch: (action: unknown) => subscribers.forEach((callback) => callback(action)),
          getState,
        },
        tmsUserSettingsSagas,
      );
    };

    // Lets the deferred channel emits and the saga effects run
    const flushPromises = () =>
      [1, 2, 3, 4, 5].reduce<Promise<void>>(
        (promise) => promise.then(() => undefined),
        Promise.resolve(),
      );

    afterEach(() => {
      jest.useRealTimers();
    });

    test('collects the changed TMS settings of the current user for the active project', async () => {
      await expect(
        runCollect(
          SETTINGS_KEY,
          { testCaseListSorting: { field: 'name', direction: 'ASC' }, lastPath: '/y' },
          { testCaseListSorting: { field: 'createdAt', direction: 'DESC' } },
        ),
      ).resolves.toEqual({
        projectKey: PROJECT_KEY,
        settings: { testCaseListSorting: { field: 'name', direction: 'ASC' } },
      });
    });

    test('ignores unchanged values, other settings, other users and pages without a project', async () => {
      const results = await Promise.all([
        runCollect(SETTINGS_KEY, { tmsFolderTreeWidth: 480 }, { tmsFolderTreeWidth: 480 }),
        runCollect(SETTINGS_KEY, { lastPath: '/y' }, {}),
        runCollect('8_settings', { tmsFolderTreeWidth: 500 }, {}),
        runCollect('launchFilters', { tmsFolderTreeWidth: 500 }, {}),
        runCollect(
          SETTINGS_KEY,
          { tmsFolderTreeWidth: 500 },
          {},
          { user: { info: { userId: USER_ID }, activeProjectKey: '' } },
        ),
      ]);

      expect(results).toEqual([null, null, null, null, null]);
    });

    test('updateStorageItem of a listed key sends it once; the server sync sends nothing', async () => {
      jest.useFakeTimers();
      // A reducer that writes local storage: the store is not read while it runs
      const getState = jest.fn(() => state);
      fetchMock.mockResolvedValue({ settings: { tmsFolderTreeWidth: 600 } });
      const task = runSagas(getState);

      updateStorageItem(SETTINGS_KEY, { testCaseLibraryFolderTreeViewMode: 'subfolders' });
      updateStorageItem(SETTINGS_KEY, { testCaseLibraryFolderTreeViewMode: 'subfolders' });
      expect(getState).not.toHaveBeenCalled();
      setStorageItem(SETTINGS_KEY, { tmsFolderTreeWidth: 700 });
      await runSync();
      await flushPromises();
      jest.advanceTimersByTime(TMS_USER_SETTINGS_SAVE_DELAY);
      await flushPromises();
      task.cancel();

      expect(getPutCalls()).toEqual([
        [
          URLS.tmsUserSettings(PROJECT_KEY),
          {
            method: 'put',
            data: { settings: { testCaseLibraryFolderTreeViewMode: 'subfolders' } },
          },
        ],
      ]);
    });

    test('a burst of changes is sent as one update with the last values', async () => {
      jest.useFakeTimers();
      fetchMock.mockResolvedValue({});
      const task = runSagas();

      const changeWidth = async (width: number) => {
        updateStorageItem(SETTINGS_KEY, { tmsFolderTreeWidth: width });
        await flushPromises();
        jest.advanceTimersByTime(TMS_USER_SETTINGS_SAVE_DELAY - 100);
      };

      await changeWidth(370);
      await changeWidth(380);
      await changeWidth(390);
      updateStorageItem(SETTINGS_KEY, { testCaseListSorting: { field: 'name', direction: 'ASC' } });
      await flushPromises();
      jest.advanceTimersByTime(TMS_USER_SETTINGS_SAVE_DELAY - 1);
      await flushPromises();

      expect(getPutCalls()).toEqual([]);

      jest.advanceTimersByTime(1);
      await flushPromises();
      task.cancel();

      expect(getPutCalls()).toEqual([
        [
          URLS.tmsUserSettings(PROJECT_KEY),
          {
            method: 'put',
            data: {
              settings: {
                tmsFolderTreeWidth: 390,
                testCaseListSorting: { field: 'name', direction: 'ASC' },
              },
            },
          },
        ],
      ]);
    });

    test('pending changes are sent at once when the page is hidden', async () => {
      jest.useFakeTimers();
      fetchMock.mockResolvedValue({});
      const task = runSagas();

      updateStorageItem(SETTINGS_KEY, { tmsFolderTreeWidth: 420 });
      await flushPromises();
      window.dispatchEvent(new Event('pagehide'));
      await flushPromises();

      expect(getPutCalls()).toEqual([
        [
          URLS.tmsUserSettings(PROJECT_KEY),
          { method: 'put', data: { settings: { tmsFolderTreeWidth: 420 } } },
        ],
      ]);

      jest.advanceTimersByTime(TMS_USER_SETTINGS_SAVE_DELAY);
      await flushPromises();
      task.cancel();

      expect(getPutCalls()).toHaveLength(1);
    });
  });
});
