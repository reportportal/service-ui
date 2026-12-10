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
import { createRoot } from 'react-dom/client';

import type { ActionItem } from 'components/actionMenu';
import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { useManualLaunchesListRowActions } from './useManualLaunchesListRowActions';

const mockPermissions = { canEditLaunch: true, canDeleteLaunch: true };

jest.mock('react-intl', () => mockReactIntl());
jest.mock('react-redux', () => ({ useSelector: () => false }));
jest.mock('hooks/useUserPermissions', () => ({ useUserPermissions: () => mockPermissions }));

const getDuplicateItem = (isQuickLaunch?: boolean) => {
  let actions: ActionItem[] = [];
  const capture = (result: ActionItem[]) => {
    actions = result;
  };
  const Probe = () => {
    capture(
      useManualLaunchesListRowActions({
        onEdit: jest.fn(),
        onDuplicate: jest.fn(),
        onDelete: jest.fn(),
        onChangeRetentionPolicy: jest.fn(),
        isQuickLaunch,
      }),
    );
    return null;
  };
  const root = createRoot(document.createElement('div'));

  act(() => root.render(createElement(Probe)));
  act(() => root.unmount());

  return { actions, duplicate: actions.find(({ label }) => label === 'Duplicate launch') };
};

describe('useManualLaunchesListRowActions: Duplicate launch', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mockPermissions.canEditLaunch = true;
  });

  test('is a menu item right after Edit launch', () => {
    const { actions, duplicate } = getDuplicateItem();

    expect(actions.map(({ label }) => label).slice(0, 2)).toEqual([
      'Edit launch',
      'Duplicate launch',
    ]);
    expect(duplicate?.hasPermission).toBe(true);
  });

  test.each([
    { case: 'a Viewer', canEditLaunch: false, isQuickLaunch: false },
    { case: 'a Quick launch', canEditLaunch: true, isQuickLaunch: true },
  ])('is hidden for $case', ({ canEditLaunch, isQuickLaunch }) => {
    mockPermissions.canEditLaunch = canEditLaunch;

    expect(getDuplicateItem(isQuickLaunch).duplicate?.hasPermission).toBe(false);
  });
});
