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
import { combineReducers } from 'redux';
import {
  START_DEMO_DATA_OPERATION,
  FINISH_DEMO_DATA_OPERATION,
  SET_DEMO_DATA_KEPT,
  SET_DEMO_DATA_JOB,
  SET_DEMO_DATA_STATUS,
  SET_DEMO_WORLD_STATUS,
} from './constants';

// The running generate or delete request of each project: { [projectKey]: { type, id } }
const operations = (state = {}, { type, payload }) => {
  switch (type) {
    case START_DEMO_DATA_OPERATION:
      return { ...state, [payload.projectKey]: { type: payload.type, id: payload.id } };
    case FINISH_DEMO_DATA_OPERATION: {
      // a completion that is not the running request of this project changes nothing
      if (state[payload.projectKey]?.id !== payload.id) {
        return state;
      }
      const { [payload.projectKey]: finished, ...rest } = state;
      return rest;
    }
    default:
      return state;
  }
};

// The objects the last delete kept, by project: { [projectKey]: string[] }
const kept = (state = {}, { type, payload }) => {
  switch (type) {
    case SET_DEMO_DATA_KEPT:
      return { ...state, [payload.projectKey]: payload.kept };
    default:
      return state;
  }
};

// The last known state of the job of each project or world, running or ended: { [key]: DemoJobStatus }
const jobs = (state = {}, { type, payload }) => {
  switch (type) {
    case SET_DEMO_DATA_JOB:
      return { ...state, [payload.projectKey]: payload.job };
    default:
      return state;
  }
};

// What GET /v1/demo/{projectKey} said about each project: { [projectKey]: { pack, job, packs } }
const status = (state = {}, { type, payload }) => {
  switch (type) {
    case SET_DEMO_DATA_STATUS:
      return { ...state, [payload.projectKey]: payload.status };
    default:
      return state;
  }
};

// What GET /v1/demo/world said about each organization: { [orgId]: { generated, projects, people, blockers, job } }
const world = (state = {}, { type, payload }) => {
  switch (type) {
    case SET_DEMO_WORLD_STATUS:
      return { ...state, [payload.orgId]: payload.status };
    default:
      return state;
  }
};

export const demoDataReducer = combineReducers({
  operations,
  kept,
  jobs,
  status,
  world,
});
