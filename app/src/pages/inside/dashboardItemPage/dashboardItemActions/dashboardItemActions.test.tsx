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
import { createRoot, Root } from 'react-dom/client';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { DashboardItemActions } from './dashboardItemActions';

interface MockAction {
  label: string;
  hasPermission?: boolean;
}

let mockActions: MockAction[] = [];
let mockCanLock = true;
let mockCanOverrideLock = false;

jest.mock('react-intl', () => mockReactIntl());
jest.mock('@reportportal/ui-kit', () => ({
  Button: () => null,
  Toggle: () => null,
  MaximizeIcon: () => null,
  MeatballMenuIcon: () => null,
  PlusIcon: () => null,
}));
jest.mock('common/hooks', () => ({
  useCanLockDashboard: () => mockCanLock,
  useCanOverrideDashboardLock: () => mockCanOverrideLock,
}));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canWorkWithWidgets: true }),
}));
jest.mock('components/actionMenu', () => ({
  ActionMenu: ({ actions }: { actions: MockAction[] }) => {
    mockActions = actions;
    return null;
  },
}));
jest.mock('pages/inside/common/lockedDashboardTooltip', () => ({
  LockedDashboardTooltip: ({ children }: { children: unknown }) => children,
}));

describe('DashboardItemActions', () => {
  let container: HTMLDivElement;
  let root: Root;

  const lockAction = () =>
    mockActions.find(({ label }) => label === 'Lock dashboard' || label === 'Unlock dashboard');

  const render = (locked: boolean) =>
    act(() => root.render(<DashboardItemActions locked={locked} owner="lena" />));

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mockActions = [];
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test.each([false, true])(
    'an Editor who is not the owner cannot lock or unlock (locked: %s)',
    (locked) => {
      mockCanLock = true;
      mockCanOverrideLock = false;
      render(locked);

      expect(lockAction()?.hasPermission).toBe(false);
    },
  );

  test.each([false, true])(
    'the owner, a manager or an administrator can lock and unlock (locked: %s)',
    (locked) => {
      mockCanLock = true;
      mockCanOverrideLock = true;
      render(locked);

      expect(lockAction()?.hasPermission).toBe(true);
    },
  );

  test('without the lock permission of the role the action is hidden', () => {
    mockCanLock = false;
    mockCanOverrideLock = true;
    render(false);

    expect(lockAction()?.hasPermission).toBe(false);
  });
});
