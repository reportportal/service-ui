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

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { Execution, ExecutionStatus } from 'types/testCase';

import { useQuickRun } from './useQuickRun';

const mockFetch = jest.fn();
const mockDispatch = jest.fn<void, [{ type: string }]>();
const mockTrackEvent = jest.fn();

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: string) =>
    selector === 'urlOrganizationAndProject'
      ? { organizationSlug: 'org', projectSlug: 'project' }
      : 'project_key',
}));

jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: mockTrackEvent }) }));

jest.mock('controllers/pages', () => ({
  MANUAL_LAUNCH_EXECUTION_PAGE: 'MANUAL_LAUNCH_EXECUTION_PAGE',
  urlOrganizationAndProjectSelector: 'urlOrganizationAndProject',
}));

jest.mock('controllers/project', () => ({ projectKeySelector: 'projectKey' }));

jest.mock('controllers/notification', () => ({
  showSuccessNotification: (payload: object) => ({ type: 'success', ...payload }),
  showErrorNotification: (payload: object) => ({ type: 'error', ...payload }),
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TEST_PLAN_ID = 3;
const TEST_CASE_ID = 7;
const QUICK_RUN_URL = `../api/v1/project/project_key/tms/test-plan/${TEST_PLAN_ID}/test-case/${TEST_CASE_ID}/quick-run`;

interface QuickRunResponseMock {
  launchId: number;
  launchName: string;
  launchCreated: boolean;
  executionId: number;
}

const quickLaunchExecution = (status: ExecutionStatus): Execution => ({
  id: 42,
  status,
  startedAt: 1,
  duration: 0,
  launch: { id: 9, name: 'Quick launch for Plan', number: 1, quickLaunch: true },
});

const navigation = (launchId: number, executionId: number) => ({
  type: 'MANUAL_LAUNCH_EXECUTION_PAGE',
  payload: {
    organizationSlug: 'org',
    projectSlug: 'project',
    launchId,
    testCaseId: TEST_CASE_ID,
    executionId,
  },
});

describe('useQuickRun', () => {
  let root: Root;
  let hook: ReturnType<typeof useQuickRun>;

  const Probe = ({ executions, testCaseId }: { executions: Execution[]; testCaseId?: number }) => {
    const result = useQuickRun({ testPlanId: TEST_PLAN_ID, testCaseId, executions });

    // eslint-disable-next-line react-hooks/globals
    hook = result;
    return null;
  };

  // null renders the panel without a selected Test Case
  const render = (executions: Execution[], testCaseId: number | null = TEST_CASE_ID) => {
    act(() => {
      root.render(createElement(Probe, { executions, testCaseId: testCaseId ?? undefined }));
    });
  };

  const click = async (times = 1) => {
    await act(async () => {
      for (let i = 0; i < times; i += 1) {
        hook.runQuickRun();
      }
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    mockFetch.mockReset();
    mockDispatch.mockReset();
    mockTrackEvent.mockReset();
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test.each([
    {
      name: 'Quick Run creates the Quick launch, alerts once and is tracked',
      executions: [],
      launchCreated: true,
      tracked: 1,
      alerts: 1,
    },
    {
      name: 'Continue Testing opens the same execution without an alert',
      executions: [quickLaunchExecution(ExecutionStatus.TO_RUN)],
      launchCreated: false,
      tracked: 0,
      alerts: 0,
    },
  ])('$name', async ({ executions, launchCreated, tracked, alerts }) => {
    mockFetch.mockResolvedValue({
      launchId: 9,
      launchName: 'Quick launch for Plan',
      launchCreated,
      executionId: 42,
    });
    render(executions);

    await click(2);

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(QUICK_RUN_URL, { method: 'post' });
    expect(mockTrackEvent).toHaveBeenCalledTimes(tracked);
    expect(mockDispatch.mock.calls.filter(([action]) => action.type === 'success')).toHaveLength(
      alerts,
    );
    expect(mockDispatch).toHaveBeenLastCalledWith(navigation(9, 42));
  });

  test('Open in Quick Launch opens the execution without a request', async () => {
    render([quickLaunchExecution(ExecutionStatus.PASSED)]);

    await click();

    expect(mockFetch).not.toHaveBeenCalled();
    expect(mockTrackEvent).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith(navigation(9, 42));
  });

  test('a failed Quick Run shows an error and stays on the page', async () => {
    mockFetch.mockRejectedValue(new Error('failed'));
    render([]);

    await click();

    expect(mockDispatch).toHaveBeenCalledTimes(1);
    expect(mockDispatch.mock.calls[0][0]).toMatchObject({ type: 'error' });
    expect(hook.isRunning).toBe(false);
  });

  test.each([
    { name: 'the panel is closed', nextTestCaseId: null },
    { name: 'another Test Case is selected', nextTestCaseId: TEST_CASE_ID + 1 },
  ])('a Quick Run that completes after $name does not navigate', async ({ nextTestCaseId }) => {
    let resolveRequest: (value: QuickRunResponseMock) => void = () => {};
    mockFetch.mockReturnValue(
      new Promise<QuickRunResponseMock>((resolve) => {
        resolveRequest = resolve;
      }),
    );
    render([]);

    await click();
    expect(hook.isRunning).toBe(true);

    render([], nextTestCaseId);
    expect(hook.isRunning).toBe(false);

    await act(async () => {
      resolveRequest({
        launchId: 9,
        launchName: 'Quick launch for Plan',
        launchCreated: false,
        executionId: 42,
      });
      await Promise.resolve();
    });

    expect(mockDispatch).not.toHaveBeenCalled();
    expect(hook.isRunning).toBe(false);
  });
});
