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
const EMPTY_LIST = [];

export const demoDataOperationSelector = (state, projectKey) =>
  state.demoData?.operations?.[projectKey] ?? null;

export const demoDataKeptSelector = (state, projectKey) =>
  state.demoData?.kept?.[projectKey] ?? EMPTY_LIST;

export const demoDataJobSelector = (state, key) => state.demoData?.jobs?.[key] ?? null;

export const demoDataStatusSelector = (state, projectKey) =>
  state.demoData?.status?.[projectKey] ?? null;

export const demoWorldStatusSelector = (state, orgId) => state.demoData?.world?.[orgId] ?? null;

export const demoDataStatusFailedSelector = (state, key) =>
  Boolean(state.demoData?.statusFailed?.[key]);
