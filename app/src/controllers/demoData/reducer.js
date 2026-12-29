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
  SET_DEMO_DATA_STATUS_FAILED,
  FETCH_DEMO_DATA_STATUS,
  FETCH_DEMO_WORLD_STATUS,
  demoWorldKey,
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
    case START_DEMO_DATA_OPERATION: {
      // the job of an earlier operation is not the progress of the new one
      const { [payload.projectKey]: previous, ...rest } = state;
      return rest;
    }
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

const withoutKey = (state, key) => {
  if (!state[key]) {
    return state;
  }
  const { [key]: removed, ...rest } = state;
  return rest;
};

// The projects and worlds whose last status read failed: { [key]: true }. A new read or an answer clears it.
const statusFailed = (state = {}, { type, payload }) => {
  switch (type) {
    case SET_DEMO_DATA_STATUS_FAILED:
      return { ...state, [payload.key]: true };
    case FETCH_DEMO_DATA_STATUS:
    case SET_DEMO_DATA_STATUS:
      return withoutKey(state, payload.projectKey);
    case FETCH_DEMO_WORLD_STATUS:
    case SET_DEMO_WORLD_STATUS:
      return withoutKey(state, demoWorldKey(payload.orgId));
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
  statusFailed,
});
