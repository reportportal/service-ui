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

import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { useDispatch } from 'react-redux';
import { useCanLockDashboard } from 'common/hooks/useCanLockDashboard';
import { useCanOverrideDashboardLock } from 'common/hooks/useCanOverrideDashboardLock';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { updateDashboardLockedAction } from 'controllers/dashboard/actionCreators';
import { DashboardActions } from './dashboardActions';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: jest.fn(),
  useSelector: jest.fn(() => 'project'),
}));
jest.mock('react-tracking', () => ({
  ...jest.requireActual('react-tracking'),
  useTracking: () => ({ trackEvent: jest.fn() }),
}));
jest.mock('common/hooks/useCanLockDashboard', () => ({ useCanLockDashboard: jest.fn() }));
jest.mock('common/hooks/useCanOverrideDashboardLock', () => ({
  useCanOverrideDashboardLock: jest.fn(),
}));
jest.mock('hooks/useUserPermissions', () => ({ useUserPermissions: jest.fn() }));
jest.mock('components/actionMenu', () => ({ ActionMenu: () => null }));

const dashboard = { id: 1, name: 'Dashboard', owner: 'owner', locked: false };

const getVisibleActions = (item, { canLock = true, canOverrideLock = true } = {}) => {
  useCanLockDashboard.mockReturnValue(canLock);
  useCanOverrideDashboardLock.mockReturnValue(canOverrideLock);
  useUserPermissions.mockReturnValue({ canWorkWithDashboard: true });

  const wrapper = mount(
    <IntlProvider locale="en" onError={() => {}}>
      <DashboardActions item={item} />
    </IntlProvider>,
  );

  return wrapper
    .find('ActionMenu')
    .prop('actions')
    .filter(({ hasPermission = true }) => hasPermission);
};

const getLabels = (actions) => actions.map(({ label }) => label);

describe('DashboardActions', () => {
  const dispatch = jest.fn();

  beforeEach(() => {
    dispatch.mockClear();
    useDispatch.mockReturnValue(dispatch);
  });

  test('shows the options in the designed order', () => {
    expect(getLabels(getVisibleActions(dashboard))).toEqual([
      'Copy configuration string',
      'Lock dashboard',
      'Duplicate dashboard',
      'Edit dashboard',
      'Delete dashboard',
    ]);
  });

  test.each([
    ['Lock dashboard', false],
    ['Unlock dashboard', true],
  ])('%s toggles the locked state', (label, locked) => {
    const item = { ...dashboard, locked };

    getVisibleActions(item)
      .find((action) => action.label === label)
      .onClick();

    expect(dispatch).toHaveBeenCalledWith(updateDashboardLockedAction(!locked, item));
  });

  test('hides the lock option without the lock permission', () => {
    expect(getLabels(getVisibleActions(dashboard, { canLock: false }))).not.toContain(
      'Lock dashboard',
    );
  });

  test('hides unlock, edit and delete of a locked dashboard from a user who cannot override the lock', () => {
    const actions = getVisibleActions({ ...dashboard, locked: true }, { canOverrideLock: false });

    expect(getLabels(actions)).toEqual(['Copy configuration string', 'Duplicate dashboard']);
  });
});
