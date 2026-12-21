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

import { act, type ReactNode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ExecutionStatus } from 'types/testCase';
import {
  ExecutionActions,
  ExecutionDetailsAddons,
  useExecutionExtensions,
  useExecutionRefresh,
  type ExecutionExtension,
} from './executionExtensions';
import { withExecutionExtensions } from './executionExtensionsProvider';

const mockUser = { userId: 'tester' };
const mockOpen = jest.fn();
const mockRefresh = jest.fn();
const mockDispatch = jest.fn();
let mockEnabled = true;
let mockCanManage = true;
jest.mock('react-redux', () => ({
  useSelector: (selector: () => unknown) => selector(),
  useDispatch: () => mockDispatch,
}));
jest.mock('controllers/plugins/uiExtensions/selectors', () => ({
  manualExecutionExtensionsSelector: () =>
    mockEnabled ? [{ pluginName: 'sample', payload: { name: 'example' } }] : [],
}));
jest.mock('controllers/user', () => ({
  userIdSelector: () => mockUser.userId,
  userInfoSelector: () => mockUser,
}));
jest.mock('controllers/organization', () => ({ activeOrganizationIdSelector: () => 1 }));
jest.mock('controllers/project', () => ({
  projectKeySelector: () => 'demo',
  projectInfoIdSelector: () => 3,
}));
jest.mock('controllers/pages', () => ({ PROJECT_SETTINGS_TAB_PAGE: 'settings' }));
jest.mock('controllers/manualLaunch', () => ({
  updateManualLaunchExecutionStatusAction: (payload: unknown) => payload,
}));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({
    canManageExecutions: mockCanManage,
    canUpdateSettings: mockCanManage,
  }),
}));
jest.mock('hooks/useTypedSelector', () => ({
  useManualLaunchId: () => 17,
  useProjectDetails: () => ({}),
}));
jest.mock('@reportportal/ui-kit', () => ({
  Button: ({ children, onClick }: { children: ReactNode; onClick: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));
interface EntryProps {
  register: (value: ExecutionExtension) => () => void;
  refresh: () => void;
  openSettings: () => void;
  updateStatus: (id: number, status: ExecutionStatus) => Promise<boolean>;
}
const captureEntry = jest.fn<void, [EntryProps]>();
const getEntry = () => captureEntry.mock.calls[captureEntry.mock.calls.length - 1][0];
function MockLoader(props: EntryProps): null {
  const { register, refresh, openSettings, updateStatus } = props;
  useEffect(() => {
    captureEntry({ register, refresh, openSettings, updateStatus });
  }, [register, refresh, openSettings, updateStatus]);
  useEffect(
    () =>
      register({
        action: { label: 'Start', icon: <span />, open: mockOpen },
        details: (_, placement) => placement,
        status: () => ({ icon: null, label: 'Active' }),
      }),
    [register],
  );
  return null;
}
jest.mock('components/extensionLoader', () => ({
  ExtensionLoader: (props: EntryProps) => <MockLoader {...props} />,
}));
const execution = { id: 11, executionStatus: ExecutionStatus.IN_PROGRESS, testCaseName: 'Example' };
const Page = withExecutionExtensions(() => {
  useExecutionRefresh(mockRefresh);
  const { status } = useExecutionExtensions();
  return (
    <>
      <ExecutionActions execution={execution} />
      <ExecutionDetailsAddons placement="page" execution={execution} />
      {status(execution)?.label}
    </>
  );
});
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  mockEnabled = true;
  mockCanManage = true;
  jest.clearAllMocks();
});
afterEach(() => {
  Reflect.deleteProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT');
});
test('registers execution contributions and removes all of them when disabled', () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  act(() => root.render(<Page />));
  expect(container.textContent).toBe('StartpageActive');
  act(() => container.querySelector('button')?.click());
  expect(mockOpen).toHaveBeenCalledWith(execution);
  getEntry().refresh();
  expect(mockRefresh).toHaveBeenCalledTimes(1);
  mockEnabled = false;
  act(() => root.render(<Page />));
  expect(container.textContent).toBe('');
  act(() => root.unmount());
  getEntry().refresh();
  expect(mockRefresh).toHaveBeenCalledTimes(1);
});
test('blocks settings and status writes without permission', async () => {
  mockCanManage = false;
  const root = createRoot(document.createElement('div'));
  act(() => root.render(<Page />));
  getEntry().openSettings();
  await expect(getEntry().updateStatus(11, ExecutionStatus.IN_PROGRESS)).resolves.toBe(false);
  expect(mockDispatch).not.toHaveBeenCalled();
  act(() => root.unmount());
});

test('scopes status changes and integration settings to the active launch and plugin', async () => {
  const root = createRoot(document.createElement('div'));
  act(() => root.render(<Page />));
  getEntry().openSettings();
  expect(mockDispatch).toHaveBeenCalledWith(
    expect.objectContaining({ type: 'settings', meta: { query: { subPage: 'sample' } } }),
  );
  mockDispatch.mockImplementationOnce(
    ({ onSuccess, onFinally }: { onSuccess: () => void; onFinally: () => void }) => {
      onSuccess();
      onFinally();
    },
  );
  await expect(getEntry().updateStatus(11, ExecutionStatus.IN_PROGRESS)).resolves.toBe(true);
  expect(mockDispatch).toHaveBeenLastCalledWith(
    expect.objectContaining({
      projectKey: 'demo',
      launchId: '17',
      executionId: 11,
      status: ExecutionStatus.IN_PROGRESS,
    }),
  );
  act(() => root.unmount());
});
