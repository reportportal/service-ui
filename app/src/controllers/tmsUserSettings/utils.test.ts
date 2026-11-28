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

import {
  TMS_USER_SETTINGS_KEYS,
  TMS_USER_SETTINGS_KEY_PREFIXES,
  TMS_USER_SETTINGS_MIGRATED_KEY,
} from './constants';
import {
  applyTmsUserSettingsToStorage,
  getChangedTmsUserSettings,
  getTmsUserSettingEntry,
  getTmsUserSettingsToMigrate,
  isTmsUserSettingKey,
  splitTmsUserSettings,
} from './utils';

const USER_ID = 7;
const SETTINGS_KEY = `${USER_ID}_settings`;
const ALL_ENTRIES = [...TMS_USER_SETTINGS_KEYS, ...TMS_USER_SETTINGS_KEY_PREFIXES];

const readSettings = () =>
  JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Record<string, unknown>;
const writeSettings = (settings: Record<string, unknown>) =>
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

describe('controllers/tmsUserSettings/utils', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('isTmsUserSettingKey accepts listed keys and keys with a listed prefix only', () => {
    expect(isTmsUserSettingKey('testCaseListPageSize')).toBe(true);
    expect(isTmsUserSettingKey('manualLaunchesPageSize')).toBe(true);
    expect(isTmsUserSettingKey('manualLaunchFolderTreeViewMode_12')).toBe(true);
    expect(getTmsUserSettingEntry('manualLaunchFolderTreeViewMode_12')).toBe(
      'manualLaunchFolderTreeViewMode_',
    );
    expect(isTmsUserSettingKey('launchesPageSize')).toBe(false);
    expect(isTmsUserSettingKey('lastPath')).toBe(false);
  });

  test('before the first sync, every local TMS setting the server lacks is copied', () => {
    writeSettings({ testCaseListPageSize: 50, milestonesPageSize: 20, lastPath: '/x' });

    expect(getTmsUserSettingsToMigrate(USER_ID, { milestonesPageSize: 100 })).toEqual({
      testCaseListPageSize: 50,
    });
  });

  test('after the first sync, nothing is copied again', () => {
    writeSettings({ testCaseListPageSize: 50, [TMS_USER_SETTINGS_MIGRATED_KEY]: ALL_ENTRIES });

    expect(getTmsUserSettingsToMigrate(USER_ID, {})).toEqual({});
  });

  test('a setting listed later is copied once although other settings were copied before', () => {
    writeSettings({
      testCaseListPageSize: 50,
      manualLaunchFolderTreeViewMode_12: 'flat',
      [TMS_USER_SETTINGS_MIGRATED_KEY]: TMS_USER_SETTINGS_KEYS,
    });

    expect(getTmsUserSettingsToMigrate(USER_ID, {})).toEqual({
      manualLaunchFolderTreeViewMode_12: 'flat',
    });
  });

  test('applyTmsUserSettingsToStorage replaces TMS keys, keeps other settings, marks entries', () => {
    writeSettings({ testCaseListPageSize: 50, milestonesPageSize: 20, lastPath: '/x' });

    applyTmsUserSettingsToStorage(USER_ID, { testCaseListPageSize: 100, unknownKey: 1 });

    expect(readSettings()).toEqual({
      testCaseListPageSize: 100,
      lastPath: '/x',
      [TMS_USER_SETTINGS_MIGRATED_KEY]: ALL_ENTRIES,
    });
  });

  test('sort, tree view mode (also the older Flat view toggle) and tree width are listed', () => {
    [
      'testCaseListSorting',
      'testCaseLibraryFolderTreeViewMode',
      'testCaseLibraryFolderTreeFlatView',
      'tmsFolderTreeWidth',
      'testPlanFolderTreeViewMode_3',
      'testPlanFolderTreeFlatView_3',
      'manualLaunchFolderTreeViewMode_12',
      'manualLaunchFolderTreeFlatView_12',
    ].forEach((key) => expect(isTmsUserSettingKey(key)).toBe(true));
    expect(getTmsUserSettingEntry('testPlanFolderTreeFlatView_3')).toBe(
      'testPlanFolderTreeFlatView_',
    );
    expect(isTmsUserSettingKey('testPlanFolderTreeViewMode')).toBe(false);
  });

  test('values stored before these settings were listed are copied once', () => {
    writeSettings({
      testCaseListPageSize: 50,
      testCaseListSorting: { field: 'name', direction: 'ASC' },
      testCaseLibraryFolderTreeFlatView: true,
      tmsFolderTreeWidth: 480,
      manualLaunchFolderTreeViewMode_12: 'subfolders',
      // the marker of the release that stored only page sizes
      [TMS_USER_SETTINGS_MIGRATED_KEY]: ['testCaseListPageSize'],
    });

    expect(getTmsUserSettingsToMigrate(USER_ID, {})).toEqual({
      testCaseListSorting: { field: 'name', direction: 'ASC' },
      testCaseLibraryFolderTreeFlatView: true,
      tmsFolderTreeWidth: 480,
      manualLaunchFolderTreeViewMode_12: 'subfolders',
    });
  });

  test('getChangedTmsUserSettings returns changed TMS keys only, a removed value as null', () => {
    const sorting = { field: 'name', direction: 'ASC' };

    expect(
      getChangedTmsUserSettings(
        {
          testCaseListSorting: { ...sorting },
          tmsFolderTreeWidth: 500,
          testCaseLibraryFolderTreeViewMode: undefined,
          lastPath: '/y',
        },
        {
          testCaseListSorting: sorting,
          tmsFolderTreeWidth: 480,
          testCaseLibraryFolderTreeViewMode: 'flat',
          lastPath: '/x',
        },
      ),
    ).toEqual({ tmsFolderTreeWidth: 500, testCaseLibraryFolderTreeViewMode: null });
    expect(getChangedTmsUserSettings({ testCaseListPageSize: 20 }, null)).toEqual({
      testCaseListPageSize: 20,
    });
    expect(getChangedTmsUserSettings(undefined, {})).toEqual({});
  });

  test('splitTmsUserSettings splits settings into parts of at most 50 keys', () => {
    const settings = Object.fromEntries(
      Array.from({ length: 120 }, (_, index) => [
        `manualLaunchFolderTreeViewMode_${index}`,
        'flat',
      ]),
    );
    const parts = splitTmsUserSettings(settings);

    expect(parts.map((part) => Object.keys(part).length)).toEqual([50, 50, 20]);
    expect(Object.assign({}, ...parts)).toEqual(settings);
    expect(splitTmsUserSettings({})).toEqual([]);
  });
});
