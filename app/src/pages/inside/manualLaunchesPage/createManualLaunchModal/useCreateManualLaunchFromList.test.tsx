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

import { act, useEffect } from 'react';
import { createRoot, Root } from 'react-dom/client';

import { CreateManualLaunchDto, LaunchFormData } from 'pages/inside/common/launchFormFields/types';
import { TestPlanLinkMode } from 'pages/inside/common/launchFormFields/testPlanLink/constants';
import { messages as launchFormMessages } from 'pages/inside/common/launchFormFields/messages';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { useCreateManualLaunchFromList } from './useCreateManualLaunchFromList';

const mockDispatch = jest.fn();
const mockCreateNewManualLaunch = jest.fn<Promise<void>, [string, CreateManualLaunchDto]>();
const mockResetHasTestPlansCache = jest.fn();

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: () => 'my-organization.it2',
}));
jest.mock('react-intl', () => ({
  defineMessages: <T,>(messages: T) => messages,
  useIntl: () => ({
    formatMessage: ({ defaultMessage }: { defaultMessage: string }) => defaultMessage,
  }),
}));
jest.mock('controllers/project', () => ({ projectKeySelector: jest.fn() }));
jest.mock('controllers/modal', () => ({ hideModalAction: () => ({ type: 'hideModal' }) }));
jest.mock('controllers/notification', () => ({
  showSuccessNotification: (payload: unknown) => ({ type: 'success', payload }),
  showErrorNotification: (payload: unknown) => ({ type: 'error', payload }),
}));
jest.mock('hooks/useHasTestPlans', () => ({
  resetHasTestPlansCache: () => {
    mockResetHasTestPlansCache();
  },
}));
jest.mock('pages/inside/common/launchFormFields/useCreateManualLaunch', () => ({
  ...jest.requireActual<object>('pages/inside/common/launchFormFields/useCreateManualLaunch'),
  createNewManualLaunch: (projectKey: string, dto: CreateManualLaunchDto) =>
    mockCreateNewManualLaunch(projectKey, dto),
}));

type HookResult = ReturnType<typeof useCreateManualLaunchFromList>;

const LAUNCH_AND_PLAN_CREATED = launchFormMessages.launchAndTestPlanCreatedSuccess.defaultMessage;

describe('useCreateManualLaunchFromList', () => {
  let container: HTMLDivElement;
  let root: Root;
  let hook: HookResult;
  const onSuccess = jest.fn();

  const HookHost = ({ onRender }: { onRender: (result: HookResult) => void }) => {
    const result = useCreateManualLaunchFromList(onSuccess);

    useEffect(() => onRender(result));

    return null;
  };

  const formValues: LaunchFormData = {
    name: 'it2 launch',
    description: '  Regression run  ',
    attributes: [{ key: 'os', value: 'linux' }],
  };

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    container = document.createElement('div');
    root = createRoot(container);
    act(() =>
      root.render(
        <HookHost
          onRender={(result) => {
            hook = result;
          }}
        />,
      ),
    );
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  it('creates an empty launch without a Test Plan', async () => {
    mockCreateNewManualLaunch.mockResolvedValue(undefined);

    await act(() => hook.handleSubmit(formValues));

    expect(mockCreateNewManualLaunch).toHaveBeenCalledWith(
      'my-organization.it2',
      expect.objectContaining({
        name: 'it2 launch',
        description: 'Regression run',
        testCaseIds: [],
        attributes: [{ key: 'os', value: 'linux' }],
      }),
    );
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'success',
        payload: { message: 'Launch "{launchName}" has been created successfully' },
      }),
    );
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'hideModal' });
    expect(mockCreateNewManualLaunch.mock.calls[0][1]).not.toHaveProperty('testPlan');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(hook.isLoading).toBe(false);
  });

  it('links the launch to the existing Test Plan chosen in the Test plan block', async () => {
    mockCreateNewManualLaunch.mockResolvedValue(undefined);

    await act(() =>
      hook.handleSubmit({
        ...formValues,
        linkToTestPlan: true,
        testPlanMode: TestPlanLinkMode.EXISTING,
        milestone: buildMilestone(5, ['Smoke']),
        testPlan: { id: 70, name: 'Smoke' },
      }),
    );

    expect(mockCreateNewManualLaunch.mock.calls[0][1].testPlan).toEqual({ id: 70 });
    expect(mockResetHasTestPlansCache).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'success',
        payload: { message: 'Launch "{launchName}" has been created successfully' },
      }),
    );
  });

  it('creates a new Test Plan with the launch and says so', async () => {
    mockCreateNewManualLaunch.mockResolvedValue(undefined);

    await act(() =>
      hook.handleSubmit({
        ...formValues,
        linkToTestPlan: true,
        testPlanMode: TestPlanLinkMode.NEW,
        milestone: buildMilestone(5, []),
        newTestPlan: { name: ' Release plan ' },
      }),
    );

    expect(mockCreateNewManualLaunch.mock.calls[0][1].testPlan).toEqual(
      expect.objectContaining({ name: 'Release plan', milestoneId: 5 }),
    );
    expect(mockResetHasTestPlansCache).toHaveBeenCalledTimes(1);
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'success',
        payload: { message: LAUNCH_AND_PLAN_CREATED },
      }),
    );
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('keeps the modal open and shows the server error when creation fails', async () => {
    mockCreateNewManualLaunch.mockRejectedValue({ message: 'Server error' });

    await act(() => hook.handleSubmit(formValues));

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'error',
      payload: { message: 'Server error' },
    });
    expect(mockDispatch).not.toHaveBeenCalledWith({ type: 'hideModal' });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
