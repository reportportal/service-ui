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

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-redux', () => ({ useSelector: () => true }));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canDeleteLaunch: true, canEditLaunch: true }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const getVisibleLabels = (isQuickLaunch: boolean): string[] => {
  let actions: ActionItem[] = [];
  const Probe = () => {
    // eslint-disable-next-line react-hooks/globals
    actions = useManualLaunchesListRowActions({
      onEdit: jest.fn(),
      onDuplicate: jest.fn(),
      onDelete: jest.fn(),
      onChangeRetentionPolicy: jest.fn(),
      isQuickLaunch,
    });
    return null;
  };
  const root = createRoot(document.createElement('div'));
  act(() => root.render(createElement(Probe)));
  act(() => root.unmount());

  return actions.filter(({ hasPermission }) => hasPermission).map(({ label }) => label);
};

describe('useManualLaunchesListRowActions', () => {
  test.each([
    [false, ['Edit launch', 'Duplicate launch', 'Mark as Important', 'Delete launch']],
    [true, ['Delete launch']],
  ])('Quick launch %s shows %j', (isQuickLaunch, labels) => {
    expect(getVisibleLabels(isQuickLaunch)).toEqual(labels);
  });
});
