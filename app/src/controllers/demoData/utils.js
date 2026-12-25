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
import { startDemoDataOperationAction } from './actionCreators';
import { demoDataOperationSelector } from './selectors';

let lastId = 0;

/**
 * Registers a generate or delete request of the project, unless one of them already runs there.
 * Check and registration happen in one synchronous step, so two clicks, or a delete confirmed
 * from a modal opened before a generate started, cannot both start a request.
 * @returns the id of the registered request, to finish it with, or null when another one runs
 */
export const startDemoDataOperation = ({ getState, dispatch }, projectKey, type) => {
  if (demoDataOperationSelector(getState(), projectKey)) {
    return null;
  }
  lastId += 1;
  const id = `${type}_${lastId}`;
  dispatch(startDemoDataOperationAction({ projectKey, type, id }));
  return id;
};
