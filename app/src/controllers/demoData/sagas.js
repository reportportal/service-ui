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

import { delay } from 'redux-saga';
import { all, call, fork, put, race, select, take, takeEvery } from 'redux-saga/effects';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { LOGOUT } from 'controllers/auth/constants';
import {
  showDefaultErrorNotification,
  showErrorNotification,
  showInfoNotification,
  showSuccessNotification,
} from 'controllers/notification';
import {
  DEMO_DATA_DELETE,
  DEMO_DATA_GENERATE,
  DEMO_JOB_DONE,
  DEMO_JOB_FINAL_STATES,
  DEMO_JOB_KIND_WORLD_DELETE,
  DEMO_JOB_KIND_START_PACK,
  DEMO_JOB_POLL_ATTEMPTS,
  DEMO_JOB_POLL_INTERVAL,
  FETCH_DEMO_DATA_STATUS,
  FETCH_DEMO_WORLD_STATUS,
  RUN_DEMO_DATA_JOB,
  demoWorldKey,
} from './constants';
import {
  finishDemoDataOperationAction,
  setDemoDataJobAction,
  setDemoDataKeptAction,
  setDemoDataStatusAction,
  setDemoDataStatusFailedAction,
  setDemoWorldStatusAction,
  startDemoDataOperationAction,
} from './actionCreators';
import { demoDataOperationSelector } from './selectors';

const isFinal = (job) => DEMO_JOB_FINAL_STATES.includes(job?.state);

// refusals of the demo endpoints that carry a sentence for the user: 409 (state of the project or organization)
// and 503 (the queue of demo jobs on the server is full)
const REFUSALS_WITH_SENTENCE = [409, 503];

const notifyRequestError = (error) =>
  REFUSALS_WITH_SENTENCE.includes(error?.status) && error.message
    ? showErrorNotification({ message: error.message })
    : showDefaultErrorNotification(error);

export function* fetchDemoDataStatus(projectKey) {
  try {
    const status = yield call(fetch, URLS.demoDataStatus(projectKey));
    yield put(setDemoDataStatusAction({ projectKey, status }));
    return status;
  } catch {
    // the cards stay as they are and the tab offers to read the status again
    yield put(setDemoDataStatusFailedAction({ key: projectKey }));
    return null;
  }
}

export function* fetchDemoWorldStatus(orgId) {
  try {
    const status = yield call(fetch, URLS.demoWorld(orgId));
    yield put(setDemoWorldStatusAction({ orgId, status }));
    return status;
  } catch (error) {
    yield put(showDefaultErrorNotification(error));
    yield put(setDemoDataStatusFailedAction({ key: demoWorldKey(orgId) }));
    return null;
  }
}

function* refreshStatus({ key, orgId }) {
  if (orgId === undefined || orgId === null) {
    yield call(fetchDemoDataStatus, key);
  } else {
    yield call(fetchDemoWorldStatus, orgId);
  }
}

// Polls a queued or running job until it ends. Polls that fail several times in a row stop the polling.
function* pollDemoDataJob({ key, job }) {
  let current = job;
  let failedPolls = 0;
  while (!isFinal(current)) {
    yield call(delay, DEMO_JOB_POLL_INTERVAL);
    try {
      current = yield call(fetch, URLS.demoDataJob(current.id));
      failedPolls = 0;
      yield put(setDemoDataJobAction({ projectKey: key, job: current }));
    } catch (error) {
      failedPolls += 1;
      if (failedPolls >= DEMO_JOB_POLL_ATTEMPTS) {
        return { error };
      }
    }
  }
  return { job: current };
}

// Polls the job to its end, tells the user, frees the operation and reads the status again
function* followJobToEnd({ key, id, job, successMessage, infoMessage, orgId }) {
  const polled = yield call(pollDemoDataJob, { key, job });
  if (polled.error) {
    yield put(showDefaultErrorNotification(polled.error));
    yield put(finishDemoDataOperationAction({ projectKey: key, id }));
    return;
  }
  const current = polled.job;
  if (current.state === DEMO_JOB_DONE) {
    if (orgId === undefined || orgId === null) {
      yield put(setDemoDataKeptAction({ projectKey: key, kept: [] }));
    }
    if (successMessage) {
      yield put(showSuccessNotification({ message: successMessage }));
    }
    if (infoMessage) {
      yield put(showInfoNotification({ message: infoMessage }));
    }
  } else if (current.message) {
    // a failed or rolled back job says what went wrong in a sentence
    yield put(showErrorNotification({ message: current.message }));
  } else {
    yield put(showDefaultErrorNotification({ message: current.state }));
  }
  yield put(finishDemoDataOperationAction({ projectKey: key, id }));
  yield call(refreshStatus, { key, orgId });
}

// Sends the generate or delete request and follows its job to the end
function* startAndFollowJob({ key, id, url, method, successMessage, infoMessage, orgId }) {
  let job;
  try {
    job = yield call(fetch, url, method === 'DELETE' ? { method } : { method, data: {} });
  } catch (error) {
    yield put(notifyRequestError(error));
    yield put(finishDemoDataOperationAction({ projectKey: key, id }));
    yield call(refreshStatus, { key, orgId });
    return;
  }
  yield put(setDemoDataJobAction({ projectKey: key, job }));
  yield call(followJobToEnd, { key, id, job, successMessage, infoMessage, orgId });
}

// Runs a step of an operation until it ends or the user logs out; a logout frees the operation
function* untilLogout(step, args) {
  const { loggedOut } = yield race({
    done: call(step, args),
    loggedOut: take(LOGOUT),
  });
  if (loggedOut) {
    yield put(finishDemoDataOperationAction({ projectKey: args.key, id: args.id }));
  }
}

/**
 * Follows a queued or running job until it ends, then tells the user and frees the operation.
 * A job that is done shows the success message, then the info message, when they are given.
 * Polls that fail several times in a row stop the following; the job itself goes on on the server.
 * A logout stops the following at any moment, also while a poll or the status read is on the way.
 */
export function* followDemoDataJob(args) {
  yield call(untilLogout, followJobToEnd, args);
}

// A logout stops the operation also while its first request is on the way, so no following starts after it
export function* runDemoDataJob({ payload }) {
  yield call(untilLogout, startAndFollowJob, payload);
}

// a job that runs while nothing in this page follows it (after a reload, or started in another tab) is followed again
function* followRunningJob({ key, job, successMessage, infoMessage, orgId }) {
  if (!job || isFinal(job)) {
    return;
  }
  const running = yield select(demoDataOperationSelector, key);
  if (running) {
    return;
  }
  const id = `restored_${job.id}`;
  const type =
    job.kind === DEMO_JOB_KIND_WORLD_DELETE || job.kind === 'delete'
      ? DEMO_DATA_DELETE
      : DEMO_DATA_GENERATE;
  yield put(startDemoDataOperationAction({ projectKey: key, type, id }));
  yield put(setDemoDataJobAction({ projectKey: key, job }));
  yield fork(followDemoDataJob, { key, id, job, successMessage, infoMessage, orgId });
}

// the status read races a logout, so a late answer restores no following after it
function* readStatusUntilLogout(read, arg) {
  const { status } = yield race({ status: call(read, arg), loggedOut: take(LOGOUT) });
  return status ?? null;
}

function* fetchStatusAndFollow({ payload: { projectKey, successMessage, infoMessage } }) {
  const status = yield call(readStatusUntilLogout, fetchDemoDataStatus, projectKey);
  const job = status?.job;
  yield call(followRunningJob, {
    key: projectKey,
    job,
    successMessage,
    // only the Quick sample tells about Auto Pattern-Analysis after the job, the Full demo says it in its dialog
    infoMessage: job?.kind === DEMO_JOB_KIND_START_PACK ? infoMessage : '',
  });
}

function* fetchWorldStatusAndFollow({ payload: { orgId, successMessage } }) {
  const status = yield call(readStatusUntilLogout, fetchDemoWorldStatus, orgId);
  yield call(followRunningJob, {
    key: demoWorldKey(orgId),
    job: status?.job,
    successMessage,
    orgId,
  });
}

function* watchRunDemoDataJob() {
  yield takeEvery(RUN_DEMO_DATA_JOB, runDemoDataJob);
}

function* watchFetchDemoDataStatus() {
  yield takeEvery(FETCH_DEMO_DATA_STATUS, fetchStatusAndFollow);
}

function* watchFetchDemoWorldStatus() {
  yield takeEvery(FETCH_DEMO_WORLD_STATUS, fetchWorldStatusAndFollow);
}

export function* demoDataSagas() {
  yield all([watchRunDemoDataJob(), watchFetchDemoDataStatus(), watchFetchDemoWorldStatus()]);
}
