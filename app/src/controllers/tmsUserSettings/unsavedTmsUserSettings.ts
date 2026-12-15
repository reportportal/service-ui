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

import { omit } from 'es-toolkit';
import { isEqual } from 'es-toolkit/compat';

import type { TmsUserSettings } from './types';

/**
 * Local changes of TMS list settings that the server has not confirmed yet, per project: changes
 * waiting for the delayed save, saves in flight and saves that failed. A server sync applies them
 * over the fetched settings, so a newer local edit is never replaced by an older server value.
 */
let unsavedByProject: Record<string, TmsUserSettings> = {};

export const addUnsavedTmsUserSettings = (projectKey: string, settings: TmsUserSettings): void => {
  unsavedByProject = {
    ...unsavedByProject,
    [projectKey]: { ...unsavedByProject[projectKey], ...settings },
  };
};

export const getUnsavedTmsUserSettings = (projectKey: string): TmsUserSettings =>
  unsavedByProject[projectKey] ?? {};

/** Forgets the keys the server saved, unless they were changed again after this save was sent. */
export const removeSavedTmsUserSettings = (projectKey: string, saved: TmsUserSettings): void => {
  const unsaved = unsavedByProject[projectKey];

  if (!unsaved) {
    return;
  }

  const rest: TmsUserSettings = Object.fromEntries(
    Object.entries(unsaved).filter(([key, value]) => !isEqual(value, saved[key])),
  );

  const others = omit(unsavedByProject, [projectKey]);

  unsavedByProject = Object.keys(rest).length ? { ...others, [projectKey]: rest } : others;
};

export const resetUnsavedTmsUserSettings = (): void => {
  unsavedByProject = {};
};
