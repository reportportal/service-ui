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

import { runSaga } from 'redux-saga';

import { PROJECT_MILESTONES_PAGE } from 'controllers/pages';
import { FETCH_ERROR, FETCH_START, FETCH_SUCCESS } from 'controllers/fetch/constants';

import { getTestPlanAction, type GetTestPlanParams } from './actionCreators';
import { getTestPlan, testPlanSagas } from './sagas';
import { ACTIVE_TEST_PLAN_NAMESPACE, TEST_PLAN_FOLDERS_NAMESPACE } from './constants';

const mockFetch = jest.fn();

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

const locationPayload = { organizationSlug: 'org', projectSlug: 'proj', testPlanId: '5' };

let prevPayload: Record<string, string> = {};
let activeTestPlan: { id: number } | null = null;

const runGetTestPlan = async (params: Partial<GetTestPlanParams> = {}) => {
  const dispatched: Array<{
    type: string;
    payload?: Record<string, unknown>;
    meta?: { namespace?: string };
  }> = [];

  await runSaga(
    {
      dispatch: (action: { type: string }) => dispatched.push(action),
      getState: () => ({
        project: { info: { projectKey: 'proj' } },
        location: { payload: locationPayload, prev: { payload: prevPayload } },
        testPlan: { data: { content: null, page: null }, activeTestPlan },
      }),
    },
    getTestPlan,
    getTestPlanAction({ testPlanId: 5, ...params }),
  ).done;

  return dispatched;
};

describe('getTestPlan saga', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    prevPayload = {};
    activeTestPlan = null;
  });

  test('redirects to milestones when the plan is not found', async () => {
    mockFetch.mockRejectedValueOnce({ errorCode: 40430, message: 'Test plan not found' });

    const dispatched = await runGetTestPlan();

    expect(dispatched.map(({ type }) => type)).toContain(PROJECT_MILESTONES_PAGE);
  });

  test('stays on the page for a 404xx code that does not mean a missing plan', async () => {
    mockFetch.mockRejectedValueOnce({ errorCode: 40412, message: 'Unable to create widget' });

    const dispatched = await runGetTestPlan();

    expect(dispatched.map(({ type }) => type)).not.toContain(PROJECT_MILESTONES_PAGE);
  });

  test('shows the error and stays on the page when loading fails for another reason', async () => {
    mockFetch.mockRejectedValueOnce({ errorCode: 5000, message: 'Statistics failed' });

    const dispatched = await runGetTestPlan();

    expect(dispatched.map(({ type }) => type)).not.toContain(PROJECT_MILESTONES_PAGE);
    expect(dispatched).toContainEqual(
      expect.objectContaining({
        payload: expect.objectContaining({
          type: 'error',
          message: 'Statistics failed',
        }) as unknown,
      }),
    );
  });

  test('reloads the plan header and folders in place when forced on the same plan', async () => {
    prevPayload = locationPayload;
    mockFetch.mockResolvedValue({ id: 5, content: [], page: { totalPages: 1 } });

    await runGetTestPlan({ folderId: '12', offset: 100, limit: 50, forceReloadPlan: true });

    const urls = mockFetch.mock.calls.map(([url]) => String(url));
    expect(urls).toHaveLength(3);
    expect(urls[0]).toContain('/tms/test-plan/5');
    expect(urls[2]).toContain('filter.eq.testFolderId=12');
    expect(urls[2]).toContain('offset=100');
  });

  describe('forced reload', () => {
    const activePlanActions = (
      dispatched: Array<{ type: string; meta?: { namespace?: string } }>,
      type: string,
    ) =>
      dispatched.filter(
        (action) => action.type === type && action.meta?.namespace === ACTIVE_TEST_PLAN_NAMESPACE,
      );

    beforeEach(() => {
      prevPayload = locationPayload;
    });

    test('keeps the shown plan mounted when it is the requested plan', async () => {
      activeTestPlan = { id: 5 };
      mockFetch.mockResolvedValue({ id: 5, content: [], page: { totalPages: 1 } });

      const dispatched = await runGetTestPlan({ forceReloadPlan: true });

      expect(activePlanActions(dispatched, FETCH_START)).toHaveLength(0);
    });

    test('keeps the shown plan when the reload fails with a non-404 error', async () => {
      activeTestPlan = { id: 5 };
      mockFetch.mockRejectedValueOnce({ errorCode: 5000, message: 'Statistics failed' });

      const dispatched = await runGetTestPlan({ forceReloadPlan: true });

      expect(activePlanActions(dispatched, FETCH_ERROR)).toHaveLength(0);
    });

    test('shows the loader when the stored plan is another plan', async () => {
      activeTestPlan = { id: 4 };
      mockFetch.mockRejectedValueOnce({ errorCode: 5000, message: 'Statistics failed' });

      const dispatched = await runGetTestPlan({ forceReloadPlan: true });

      expect(activePlanActions(dispatched, FETCH_START)).toHaveLength(1);
      expect(activePlanActions(dispatched, FETCH_ERROR)).toHaveLength(1);
    });

    test('shows the loader when no plan is stored', async () => {
      mockFetch.mockResolvedValue({ id: 5, content: [], page: { totalPages: 1 } });

      const dispatched = await runGetTestPlan({ forceReloadPlan: true });

      expect(activePlanActions(dispatched, FETCH_START)).toHaveLength(1);
    });
  });

  test('does not refetch the plan on the same plan without the flag', async () => {
    prevPayload = locationPayload;
    mockFetch.mockResolvedValue({ content: [] });

    await runGetTestPlan();

    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
  describe('a forced reload replaced by a newer request', () => {
    const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

    const startWatcher = () => {
      type SagaAction = { type: string; meta?: { namespace?: string } };
      let listeners: Array<(action: SagaAction) => void> = [];
      const channel = {
        put: (action: SagaAction) => listeners.forEach((listener) => listener(action)),
      };
      const dispatched: SagaAction[] = [];
      const task = runSaga(
        {
          subscribe: (listener: (action: SagaAction) => void) => {
            listeners.push(listener);

            return () => {
              listeners = listeners.filter((item) => item !== listener);
            };
          },
          dispatch: (action: SagaAction) => {
            dispatched.push(action);
            channel.put(action);
          },
          getState: () => ({
            project: { info: { projectKey: 'proj' } },
            location: { payload: locationPayload, prev: { payload: prevPayload } },
            testPlan: { data: { content: null, page: null }, activeTestPlan },
          }),
        },
        testPlanSagas,
      );

      return { channel, dispatched, task };
    };

    const planUrls = () =>
      mockFetch.mock.calls
        .map(([url]) => String(url))
        .filter((url) => url.includes('/tms/test-plan/5') && !url.includes('test-case'));

    beforeEach(() => {
      prevPayload = locationPayload;
      activeTestPlan = { id: 5 };
    });

    test('still reloads the plan header and folders on the same plan', async () => {
      const { channel, dispatched, task } = startWatcher();

      mockFetch.mockReturnValueOnce(new Promise(() => {}));
      channel.put(getTestPlanAction({ testPlanId: 5, forceReloadPlan: true }));
      await flush();

      mockFetch.mockResolvedValue({ id: 5, content: [], page: { totalPages: 1 } });
      channel.put(getTestPlanAction({ testPlanId: 5, offset: 50 }));
      await flush();

      expect(planUrls()).toHaveLength(2);
      expect(
        dispatched.filter(
          ({ type, meta }) =>
            type === FETCH_SUCCESS &&
            [ACTIVE_TEST_PLAN_NAMESPACE, TEST_PLAN_FOLDERS_NAMESPACE].some(
              (namespace) => namespace === meta?.namespace,
            ),
        ),
      ).toHaveLength(2);
      expect(
        dispatched.filter(
          ({ type, meta }) =>
            type === FETCH_START && meta?.namespace === ACTIVE_TEST_PLAN_NAMESPACE,
        ),
      ).toHaveLength(0);

      task.cancel();
    });

    test('does not reload the plan again once the replacing request has stored it', async () => {
      const { channel, task } = startWatcher();

      mockFetch.mockReturnValueOnce(new Promise(() => {}));
      channel.put(getTestPlanAction({ testPlanId: 5, forceReloadPlan: true }));
      await flush();

      mockFetch.mockResolvedValue({ id: 5, content: [], page: { totalPages: 1 } });
      channel.put(getTestPlanAction({ testPlanId: 5, offset: 50 }));
      await flush();
      mockFetch.mockClear();

      channel.put(getTestPlanAction({ testPlanId: 5, offset: 100 }));
      await flush();

      expect(mockFetch).toHaveBeenCalledTimes(1);

      task.cancel();
    });
  });
});
