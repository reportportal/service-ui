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
  START_DEMO_DATA_OPERATION,
  FINISH_DEMO_DATA_OPERATION,
  SET_DEMO_DATA_KEPT,
} from './constants';

export const startDemoDataOperationAction = ({ projectKey, type, id }) => ({
  type: START_DEMO_DATA_OPERATION,
  payload: { projectKey, type, id },
});

export const finishDemoDataOperationAction = ({ projectKey, id }) => ({
  type: FINISH_DEMO_DATA_OPERATION,
  payload: { projectKey, id },
});

export const setDemoDataKeptAction = ({ projectKey, kept }) => ({
  type: SET_DEMO_DATA_KEPT,
  payload: { projectKey, kept },
});
