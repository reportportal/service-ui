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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { IN_PROGRESS } from 'common/constants/testStatuses';
import { MANUAL_LAUNCH_EXECUTION_PAGE } from 'controllers/pages/constants';
import { ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';

import { useOpenExecutionFromStatus } from './useOpenExecutionFromStatus';

const UPDATE_STATUS = 'UPDATE_STATUS';
const mockDispatch = jest.fn();
let mockLocation = { type: 'MANUAL_LAUNCH_DETAILS_PAGE' };

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: unknown) =>
    selector === jest.requireMock<{ locationSelector: unknown }>('controllers/pages').locationSelector
      ? mockLocation
      : 'project_key',
}));

jest.mock('controllers/pages', () => ({ locationSelector: jest.fn() }));

jest.mock('controllers/manualLaunch', () => ({
  updateManualLaunchExecutionStatusAction: (payload: unknown) => ({
    type: 'UPDATE_STATUS',
    payload,
  }),
}));

jest.mock('controllers/project', () => ({ projectKeySelector: jest.fn() }));

jest.mock('hooks/useTypedSelector', () => ({
  useManualLaunchId: () => 33,
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'project' }),
}));

type HookApi = ReturnType<typeof useOpenExecutionFromStatus>;
type StatusUpdatePayload = { onSuccess: () => void; onFinally: () => void };

const buildExecution = (id: number, executionStatus: ExecutionStatus) => ({
  id,
  testCaseId: id * 10,
  executionStatus,
});

const executionPageLink = (id: number) => ({
  type: MANUAL_LAUNCH_EXECUTION_PAGE,
  payload: {
    organizationSlug: 'org',
    projectSlug: 'project',
    launchId: 33,
    testCaseId: id * 10,
    executionId: id,
  },
});

const clickPlayFrom = (api: HookApi, id: number) =>
  api.openExecutionFromStatus(buildExecution(id, ExecutionStatus.TO_RUN));

describe('useOpenExecutionFromStatus', () => {
  let container: HTMLDivElement;
  let root: Root;
  let hookApi: HookApi;

  const capture = (api: HookApi) => {
    hookApi = api;
  };

  const HookHost = () => {
    capture(useOpenExecutionFromStatus());

    return null;
  };

  const getStatusUpdates = () =>
    mockDispatch.mock.calls
      .map(([action]: [{ type: string; payload: StatusUpdatePayload }]) => action)
      .filter(({ type }) => type === UPDATE_STATUS);

  const clickPlay = (id: number) => {
    clickPlayFrom(hookApi, id);
    const updates = getStatusUpdates();

    return updates[updates.length - 1].payload;
  };

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockDispatch.mockClear();
    container = document.createElement('div');
    root = createRoot(container);
    act(() => root.render(<HookHost />));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test.each([
    ExecutionStatus.IN_PROGRESS,
    ExecutionStatus.PASSED,
    ExecutionStatus.FAILED,
    ExecutionStatus.SKIPPED,
  ])('should open the execution page for %s without changing the status', (status) => {
    hookApi.openExecutionFromStatus(buildExecution(11, status));

    expect(mockDispatch.mock.calls).toEqual([[executionPageLink(11)]]);
  });

  test('should set To run to In progress and then open the execution page', () => {
    const { onSuccess } = clickPlay(11);

    expect(getStatusUpdates()[0].payload).toMatchObject({
      projectKey: 'project_key',
      launchId: 33,
      executionId: 11,
      status: IN_PROGRESS,
    });
    expect(mockDispatch).not.toHaveBeenCalledWith(executionPageLink(11));

    onSuccess();

    expect(mockDispatch).toHaveBeenLastCalledWith(executionPageLink(11));
  });

  test('should not start the same Play twice while its update is pending', () => {
    clickPlay(11);
    clickPlay(11);

    expect(getStatusUpdates()).toHaveLength(1);
  });

  test('should open the page for a repeated Play although an older request on it failed', () => {
    const firstOnA = clickPlay(11);
    clickPlay(12);
    const secondOnA = clickPlay(11);

    // The first request on A fails: the saga skips onSuccess and runs onFinally only.
    firstOnA.onFinally();
    secondOnA.onSuccess();

    expect(mockDispatch).toHaveBeenLastCalledWith(executionPageLink(11));
  });

  test('should allow Play again once the previous update has finished', () => {
    clickPlay(11).onFinally();
    clickPlay(11);

    expect(getStatusUpdates()).toHaveLength(2);
  });

  test.each<[string, (api: HookApi) => void]>([
    ['the user opened the side panel or the name', (api) => api.cancelPendingRun()],
    ['the user clicked Play on another row', (api) => clickPlayFrom(api, 12)],
    [
      'the user opened another execution from its status',
      (api) => api.openExecutionFromStatus(buildExecution(12, ExecutionStatus.PASSED)),
    ],
    [
      'the user changed the folder, page or search',
      () => {
        mockLocation = { type: 'MANUAL_LAUNCH_DETAILS_PAGE' };
        act(() => root.render(<HookHost />));
      },
    ],
    ['the list was left', () => act(() => root.unmount())],
  ])('should not open the execution page after Play once %s', (_, moveOn) => {
    const { onSuccess } = clickPlay(11);

    moveOn(hookApi);
    onSuccess();

    expect(mockDispatch).not.toHaveBeenCalledWith(executionPageLink(11));
  });
});
