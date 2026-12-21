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

import { isEqual } from 'es-toolkit/compat';

import { getStorageItem, setStorageItem } from 'common/utils/storageUtils';

import {
  TMS_USER_SETTINGS_KEYS,
  TMS_USER_SETTINGS_KEY_PREFIXES,
  TMS_USER_SETTINGS_MAX_KEYS_PER_REQUEST,
  TMS_USER_SETTINGS_MIGRATED_KEY,
} from './constants';
import type { TmsUserSettings } from './types';

export const USER_SETTINGS_KEY_SUFFIX = '_settings';

export const getUserSettingsKey = (userId: string | number) =>
  `${userId}${USER_SETTINGS_KEY_SUFFIX}`;

const getLocalUserSettings = (userId: string | number): TmsUserSettings =>
  (getStorageItem(getUserSettingsKey(userId)) as TmsUserSettings | null) ?? {};

const pickTmsSettings = (settings: TmsUserSettings): TmsUserSettings =>
  Object.fromEntries(Object.entries(settings).filter(([key]) => isTmsUserSettingKey(key)));

/** The listed key or key prefix a TMS list setting belongs to, or undefined for other settings. */
export const getTmsUserSettingEntry = (key: string): string | undefined =>
  TMS_USER_SETTINGS_KEYS.includes(key)
    ? key
    : TMS_USER_SETTINGS_KEY_PREFIXES.find((prefix) => key.startsWith(prefix));

export const isTmsUserSettingKey = (key: string): boolean => Boolean(getTmsUserSettingEntry(key));

const getMigratedEntries = (settings: TmsUserSettings): string[] => {
  const value = settings[TMS_USER_SETTINGS_MIGRATED_KEY];

  return Array.isArray(value) ? (value as string[]) : [];
};

/**
 * Local TMS list settings that were never copied to the server from this browser and that the
 * server does not have for the project yet. A setting listed later (a new key in
 * TMS_USER_SETTINGS_KEYS) is copied on the next load, too.
 */
export const getTmsUserSettingsToMigrate = (
  userId: string | number,
  serverSettings: TmsUserSettings,
): TmsUserSettings => {
  const settings = getLocalUserSettings(userId);
  const migratedEntries = getMigratedEntries(settings);

  return Object.fromEntries(
    Object.entries(pickTmsSettings(settings)).filter(
      ([key]) => !(key in serverSettings) && !migratedEntries.includes(getTmsUserSettingEntry(key)),
    ),
  );
};

/**
 * Replaces the TMS list settings in local storage with the settings of the project from the
 * server: keys from the server are written, other TMS keys are removed, so the values of another
 * project do not apply. Other user settings stay as they are. All listed keys and prefixes are
 * marked as copied to the server. Nothing is written when the values are the same.
 */
export const applyTmsUserSettingsToStorage = (
  userId: string | number,
  serverSettings: TmsUserSettings,
): void => {
  const settings = getLocalUserSettings(userId);
  const otherSettings = Object.fromEntries(
    Object.entries(settings).filter(([key]) => !isTmsUserSettingKey(key)),
  );

  const nextSettings = {
    ...otherSettings,
    ...pickTmsSettings(serverSettings),
    [TMS_USER_SETTINGS_MIGRATED_KEY]: [
      ...TMS_USER_SETTINGS_KEYS,
      ...TMS_USER_SETTINGS_KEY_PREFIXES,
    ],
  };

  // Every write of a changed value is a storage event in the other tabs, which re-read some
  // settings (the Test Case list sort): write only when something changed.
  if (!isEqual(nextSettings, settings)) {
    setStorageItem(getUserSettingsKey(userId), nextSettings);
  }
};

/**
 * TMS list settings that an update of the user settings in local storage changed. A removed value
 * is null, which removes the key on the server.
 */
export const getChangedTmsUserSettings = (
  update: TmsUserSettings | null | undefined,
  previousSettings: TmsUserSettings | null | undefined,
): TmsUserSettings =>
  Object.fromEntries(
    Object.entries(pickTmsSettings(update ?? {}))
      .filter(([key, value]) => !isEqual(value, previousSettings?.[key]))
      .map(([key, value]) => [key, value ?? null]),
  );

/** Splits settings into parts the API accepts in one update. */
export const splitTmsUserSettings = (settings: TmsUserSettings): TmsUserSettings[] => {
  const entries = Object.entries(settings);
  const parts: TmsUserSettings[] = [];

  for (let start = 0; start < entries.length; start += TMS_USER_SETTINGS_MAX_KEYS_PER_REQUEST) {
    parts.push(
      Object.fromEntries(entries.slice(start, start + TMS_USER_SETTINGS_MAX_KEYS_PER_REQUEST)),
    );
  }

  return parts;
};
