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
  SET_DEMO_DATA_JOB,
  SET_DEMO_DATA_STATUS,
  FETCH_DEMO_DATA_STATUS,
  SET_DEMO_WORLD_STATUS,
  SET_DEMO_DATA_STATUS_FAILED,
  FETCH_DEMO_WORLD_STATUS,
  RUN_DEMO_DATA_JOB,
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

export const setDemoDataJobAction = ({ projectKey, job }) => ({
  type: SET_DEMO_DATA_JOB,
  payload: { projectKey, job },
});

export const setDemoDataStatusAction = ({ projectKey, status }) => ({
  type: SET_DEMO_DATA_STATUS,
  payload: { projectKey, status },
});

/**
 * Reads what is in the project and its running job; a running job is followed again, so the page shows its progress
 * after a reload too.
 * @param projectKey the project
 * @param successMessage the notification for a followed job that ends well
 */
export const fetchDemoDataStatusAction = ({
  projectKey,
  successMessage = '',
  infoMessage = '',
}) => ({
  type: FETCH_DEMO_DATA_STATUS,
  payload: { projectKey, successMessage, infoMessage },
});

export const setDemoWorldStatusAction = ({ orgId, status }) => ({
  type: SET_DEMO_WORLD_STATUS,
  payload: { orgId, status },
});

export const fetchDemoWorldStatusAction = ({ orgId, successMessage = '' }) => ({
  type: FETCH_DEMO_WORLD_STATUS,
  payload: { orgId, successMessage },
});

/**
 * Sends the request that queues a demo data job and follows the job to its end. The operation must be registered
 * with startDemoDataOperation first; the saga finishes it.
 * @param key the project key, or demoWorldKey(orgId) for the world
 * @param id the id of the registered operation
 * @param url the request that queues the job
 * @param method its method
 * @param successMessage the notification when the job is done
 * @param orgId for the world: the organization, to read its status again at the end
 */
export const runDemoDataJobAction = ({
  key,
  id,
  url,
  method,
  successMessage,
  infoMessage,
  orgId,
}) => ({
  type: RUN_DEMO_DATA_JOB,
  payload: { key, id, url, method, successMessage, infoMessage, orgId },
});

// the status of a project or the world (by its key) could not be read
export const setDemoDataStatusFailedAction = ({ key }) => ({
  type: SET_DEMO_DATA_STATUS_FAILED,
  payload: { key },
});
