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
export const START_DEMO_DATA_OPERATION = 'START_DEMO_DATA_OPERATION';
export const FINISH_DEMO_DATA_OPERATION = 'FINISH_DEMO_DATA_OPERATION';
export const SET_DEMO_DATA_KEPT = 'SET_DEMO_DATA_KEPT';

export const DEMO_DATA_GENERATE = 'generate';
export const DEMO_DATA_DELETE = 'delete';
export const SET_DEMO_DATA_JOB = 'SET_DEMO_DATA_JOB';
export const SET_DEMO_DATA_STATUS = 'SET_DEMO_DATA_STATUS';
export const FETCH_DEMO_DATA_STATUS = 'FETCH_DEMO_DATA_STATUS';
export const SET_DEMO_WORLD_STATUS = 'SET_DEMO_WORLD_STATUS';
export const SET_DEMO_DATA_STATUS_FAILED = 'SET_DEMO_DATA_STATUS_FAILED';
export const FETCH_DEMO_WORLD_STATUS = 'FETCH_DEMO_WORLD_STATUS';
export const RUN_DEMO_DATA_JOB = 'RUN_DEMO_DATA_JOB';

// the packs a project can get: the Quick sample and the Full demo
export const DEMO_PACK_START = 'start';
export const DEMO_PACK_HERO = 'hero';

// The Full demo (its card and "Replace with" in a project) and the demo world tab of an organization. Hidden in the
// release: the project tab offers only the Quick sample. The server side stays as it is.
export const DEMO_FULL_PACKS_ENABLED = false;

// job states that a job does not leave
export const DEMO_JOB_FINAL_STATES = ['DONE', 'FAILED', 'ROLLED_BACK'];
export const DEMO_JOB_DONE = 'DONE';
export const DEMO_JOB_KIND_WORLD_DELETE = 'world-delete';
export const DEMO_JOB_KIND_START_PACK = 'start-pack';

export const DEMO_JOB_POLL_INTERVAL = 2000;
// polls of a job that may fail in a row (a short network problem) before the page stops following it
export const DEMO_JOB_POLL_ATTEMPTS = 3;

// the key of the world of an organization in the operations and jobs of the store
export const demoWorldKey = (orgId) => `world:${orgId}`;
