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

import { fetch } from 'common/utils';
import { LOGOUT } from 'controllers/auth/constants';
import {
  SHOW_DEFAULT_ERROR_NOTIFICATION,
  SHOW_NOTIFICATION,
} from 'controllers/notification/constants';
import { createDemoDataTestStore } from 'pages/inside/projectSettingsPageContainer/content/demoDataContent/testStore';
import {
  fetchDemoDataStatusAction,
  fetchDemoWorldStatusAction,
  runDemoDataJobAction,
} from './actionCreators';
import { DEMO_DATA_GENERATE, demoWorldKey } from './constants';
import {
  demoDataJobSelector,
  demoDataKeptSelector,
  demoDataOperationSelector,
  demoDataStatusFailedSelector,
  demoDataStatusSelector,
  demoWorldStatusSelector,
} from './selectors';
import { startDemoDataOperation } from './utils';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('./constants', () => ({
  ...jest.requireActual('./constants'),
  DEMO_JOB_POLL_INTERVAL: 1,
}));

const PROJECT = 'demo_project';
const job = (state, extra = {}) => ({ id: 'job-1', kind: 'pack', state, step: null, ...extra });

// answers by url: a value, a function of the call number, or an error to throw
const answer = (routes) => {
  const calls = {};
  fetch.mockImplementation((url) => {
    const route = Object.keys(routes).find((prefix) => url.startsWith(prefix));
    if (!route) {
      return Promise.reject(new Error(`unexpected ${url}`));
    }
    calls[route] = (calls[route] ?? 0) + 1;
    const value = typeof routes[route] === 'function' ? routes[route](calls[route]) : routes[route];
    return value instanceof Error || value?.reject
      ? Promise.reject(value.reject ?? value)
      : Promise.resolve(value);
  });
};

const settle = () => new Promise((resolve) => setTimeout(resolve, 30));

const STATUS_URL = `../api/v1/demo/${PROJECT}`;
const JOB_URL = '../api/v1/demo/jobs/job-1';
const PACK_URL = `../api/v1/demo/${PROJECT}/packs/hero`;

describe('demo data sagas', () => {
  let testStore;
  const state = () => testStore.store.getState();

  const startJob = () => {
    const id = startDemoDataOperation(testStore.store, PROJECT, DEMO_DATA_GENERATE);
    testStore.store.dispatch(
      runDemoDataJobAction({
        key: PROJECT,
        id,
        url: PACK_URL,
        method: 'POST',
        successMessage: 'Demo data has been generated',
      }),
    );
  };

  beforeEach(() => {
    fetch.mockReset();
    testStore = createDemoDataTestStore(PROJECT, { sagas: true });
  });

  test('follows a job to its end, says so, frees the project and reads its status again', async () => {
    answer({
      [PACK_URL]: job('QUEUED'),
      [JOB_URL]: (n) =>
        n === 1
          ? job('RUNNING', { step: 'launches', launchesDone: 2, launchesTotal: 73 })
          : job('DONE'),
      [STATUS_URL]: { pack: 'hero', job: null, packs: [] },
    });

    startJob();
    await settle();

    expect(fetch).toHaveBeenCalledWith(PACK_URL, { method: 'POST', data: {} });
    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
    expect(demoDataJobSelector(state(), PROJECT).state).toBe('DONE');
    expect(demoDataStatusSelector(state(), PROJECT).pack).toBe('hero');
    expect(demoDataKeptSelector(state(), PROJECT)).toEqual([]);
    expect(testStore.dispatched(SHOW_NOTIFICATION)[0].payload.message).toBe(
      'Demo data has been generated',
    );
  });

  test('shows the info message after the success message of a job that is done', async () => {
    answer({
      [PACK_URL]: job('QUEUED'),
      [JOB_URL]: job('DONE'),
      [STATUS_URL]: { pack: 'start', job: null, packs: [] },
    });
    const id = startDemoDataOperation(testStore.store, PROJECT, DEMO_DATA_GENERATE);
    testStore.store.dispatch(
      runDemoDataJobAction({
        key: PROJECT,
        id,
        url: PACK_URL,
        method: 'POST',
        successMessage: 'Generated',
        infoMessage: 'Pattern analysis is on',
      }),
    );
    await settle();

    const shown = testStore.dispatched(SHOW_NOTIFICATION).map((action) => action.payload);
    expect(shown.map((payload) => payload.message)).toEqual([
      'Generated',
      'Pattern analysis is on',
    ]);
    expect(shown[1].type).toBe('info');
  });

  test('shows no info message for a job that failed', async () => {
    answer({
      [PACK_URL]: job('QUEUED'),
      [JOB_URL]: job('ROLLED_BACK', { message: 'It failed' }),
      [STATUS_URL]: { pack: null, job: null, packs: [] },
    });
    const id = startDemoDataOperation(testStore.store, PROJECT, DEMO_DATA_GENERATE);
    testStore.store.dispatch(
      runDemoDataJobAction({
        key: PROJECT,
        id,
        url: PACK_URL,
        method: 'POST',
        successMessage: 'Generated',
        infoMessage: 'Pattern analysis is on',
      }),
    );
    await settle();

    expect(testStore.dispatched(SHOW_NOTIFICATION).map((action) => action.payload.message)).toEqual(
      ['It failed'],
    );
  });

  test('keeps the project busy while the job runs', async () => {
    answer({ [PACK_URL]: job('RUNNING'), [JOB_URL]: job('RUNNING') });

    startJob();
    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)?.type).toBe(DEMO_DATA_GENERATE);
    expect(demoDataJobSelector(state(), PROJECT).state).toBe('RUNNING');
    testStore.store.dispatch({ type: LOGOUT });
    await settle();
  });

  test('shows the sentence of a refused request and frees the project', async () => {
    const message = 'Quick sample is in the project. Replace it, or delete it first.';
    answer({
      [PACK_URL]: { reject: { status: 409, message } },
      [STATUS_URL]: { pack: 'start', job: null, packs: [] },
    });

    startJob();
    await settle();

    expect(testStore.dispatched(SHOW_NOTIFICATION)[0].payload.message).toBe(message);
    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
  });

  test('shows the sentence of a full queue of demo jobs (503)', async () => {
    const message =
      'Demo data is being generated elsewhere on this server. Try again in a few minutes.';
    answer({
      [PACK_URL]: { reject: { status: 503, message } },
      [STATUS_URL]: { pack: null, job: null, packs: [] },
    });

    startJob();
    await settle();

    const shown = testStore.dispatched(SHOW_NOTIFICATION)[0].payload;
    expect(shown.message).toBe(message);
    expect(shown.type).toBe('error');
    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
  });

  test('shows the message of a job that failed', async () => {
    answer({
      [PACK_URL]: job('RUNNING'),
      [JOB_URL]: job('ROLLED_BACK', { message: 'The pattern rule name is taken.' }),
      [STATUS_URL]: { pack: null, job: null, packs: [] },
    });

    startJob();
    await settle();

    const [toast] = testStore.dispatched(SHOW_NOTIFICATION);
    expect(toast.payload.message).toBe('The pattern rule name is taken.');
    expect(toast.payload.type).toBe('error');
    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
  });

  test('stops following after several failed polls in a row', async () => {
    answer({
      [PACK_URL]: job('RUNNING'),
      [JOB_URL]: { reject: { message: 'Network error' } },
    });

    startJob();
    await settle();

    expect(testStore.dispatched(SHOW_DEFAULT_ERROR_NOTIFICATION)).toHaveLength(1);
    expect(fetch.mock.calls.filter(([url]) => url === JOB_URL)).toHaveLength(3);
    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
  });

  test('stops following on logout', async () => {
    answer({ [PACK_URL]: job('RUNNING'), [JOB_URL]: job('RUNNING') });

    startJob();
    await settle();
    testStore.store.dispatch({ type: LOGOUT });
    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
  });

  test('stops following on a logout that comes while a poll is on the way', async () => {
    let releasePoll;
    fetch.mockImplementation((url) =>
      url === PACK_URL
        ? Promise.resolve(job('RUNNING'))
        : new Promise((resolve, reject) => {
            releasePoll = () => reject(new Error('aborted'));
          }),
    );

    startJob();
    await settle();
    testStore.store.dispatch({ type: LOGOUT });
    releasePoll();
    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
    expect(fetch.mock.calls.filter(([url]) => url === JOB_URL)).toHaveLength(1);
    expect(testStore.dispatched(SHOW_DEFAULT_ERROR_NOTIFICATION)).toHaveLength(0);
  });

  test('a logout while the first request is on the way starts no following', async () => {
    let answerStart;
    fetch.mockImplementation((url) =>
      url === PACK_URL
        ? new Promise((resolve) => {
            answerStart = resolve;
          })
        : Promise.resolve(job('RUNNING')),
    );

    startJob();
    await settle();
    testStore.store.dispatch({ type: LOGOUT });
    answerStart(job('RUNNING'));
    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
    expect(fetch.mock.calls.filter(([url]) => url !== PACK_URL)).toHaveLength(0);
  });

  test('a logout while the status is read restores no following', async () => {
    let answerStatus;
    fetch.mockImplementation((url) =>
      url === STATUS_URL
        ? new Promise((resolve) => {
            answerStatus = resolve;
          })
        : Promise.resolve(job('RUNNING')),
    );

    testStore.store.dispatch(fetchDemoDataStatusAction({ projectKey: PROJECT }));
    await settle();
    testStore.store.dispatch({ type: LOGOUT });
    answerStatus({ pack: null, job: job('RUNNING'), packs: [] });
    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
    expect(fetch.mock.calls.filter(([url]) => url !== STATUS_URL)).toHaveLength(0);
  });

  test('remembers a failed status read of a project and of a world', async () => {
    answer({
      [STATUS_URL]: { reject: { message: 'Network error' } },
      '../api/v1/demo/world': {
        reject: { message: 'Network error' },
      },
    });

    testStore.store.dispatch(fetchDemoDataStatusAction({ projectKey: PROJECT }));
    testStore.store.dispatch(fetchDemoWorldStatusAction({ orgId: 1 }));
    await settle();

    expect(demoDataStatusFailedSelector(state(), PROJECT)).toBe(true);
    expect(demoDataStatusFailedSelector(state(), demoWorldKey(1))).toBe(true);
  });

  test('follows again a job that runs when the page reads the status, e.g. after a reload', async () => {
    answer({
      [STATUS_URL]: (n) =>
        n === 1
          ? { pack: null, job: job('RUNNING', { step: 'settings', kind: 'start-pack' }), packs: [] }
          : { pack: 'start', job: null, packs: [] },
      [JOB_URL]: job('DONE'),
    });

    testStore.store.dispatch(
      fetchDemoDataStatusAction({
        projectKey: PROJECT,
        successMessage: 'Generated',
        infoMessage: 'Pattern analysis is on',
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(demoDataOperationSelector(state(), PROJECT)?.id).toBe('restored_job-1');

    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)).toBeNull();
    expect(demoDataStatusSelector(state(), PROJECT).pack).toBe('start');
    expect(testStore.dispatched(SHOW_NOTIFICATION)[0].payload.message).toBe('Generated');
    expect(testStore.dispatched(SHOW_NOTIFICATION)[1].payload.message).toBe(
      'Pattern analysis is on',
    );
  });

  test('a restored full demo job ends with the success message only', async () => {
    answer({
      [STATUS_URL]: (n) =>
        n === 1
          ? { pack: null, job: job('RUNNING', { step: 'launches', kind: 'hero-pack' }), packs: [] }
          : { pack: 'hero', job: null, packs: [] },
      [JOB_URL]: job('DONE', { kind: 'hero-pack' }),
    });

    testStore.store.dispatch(
      fetchDemoDataStatusAction({
        projectKey: PROJECT,
        successMessage: 'Generated',
        infoMessage: 'Pattern analysis is on',
      }),
    );
    await settle();

    expect(testStore.dispatched(SHOW_NOTIFICATION).map((action) => action.payload.message)).toEqual(
      ['Generated'],
    );
  });

  test('does not follow a job twice', async () => {
    answer({
      [STATUS_URL]: { pack: null, job: job('RUNNING'), packs: [] },
      [JOB_URL]: job('RUNNING'),
    });
    const id = startDemoDataOperation(testStore.store, PROJECT, DEMO_DATA_GENERATE);

    testStore.store.dispatch(fetchDemoDataStatusAction({ projectKey: PROJECT }));
    await settle();

    expect(demoDataOperationSelector(state(), PROJECT)?.id).toBe(id);
    expect(fetch.mock.calls.filter(([url]) => url === JOB_URL)).toHaveLength(0);
  });

  test('reads the world of an organization and follows its running job', async () => {
    answer({
      '../api/v1/demo/world': (n) =>
        n === 1
          ? {
              generated: false,
              projects: [],
              people: [],
              blockers: [],
              job: job('RUNNING', { kind: 'world-delete' }),
            }
          : { generated: false, projects: [], people: [], blockers: [], job: null },
      [JOB_URL]: job('DONE', { kind: 'world-delete' }),
    });

    testStore.store.dispatch(fetchDemoWorldStatusAction({ orgId: 1 }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(demoDataOperationSelector(state(), demoWorldKey(1))?.type).toBe('delete');
    expect(fetch.mock.calls[0][0]).toBe('../api/v1/demo/world?orgId=1');

    await settle();

    expect(demoDataOperationSelector(state(), demoWorldKey(1))).toBeNull();
    expect(demoWorldStatusSelector(state(), 1).job).toBeNull();
  });
});
