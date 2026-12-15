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
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { fetch } from 'common/utils';
import { MANUAL_LAUNCHES_PAGE } from 'controllers/pages';
import { getManualLaunchAction } from 'controllers/manualLaunch';
import { ActionMenu, ActionItem } from 'components/actionMenu';
import { messages as editManualLaunchMessages } from '../../editManualLaunchModal/messages';
import { LaunchHeaderActions } from './launchHeaderActions';

const mockDispatch = jest.fn();
const mockOpenEditModal = jest.fn();
const mockOpenDeleteModal = jest.fn();
const mockEditModalOptions: { onSuccess?: () => void; successMessage?: unknown }[] = [];
const mockDeleteModalOptions: { onSuccess?: () => void }[] = [];
let mockPermissions = { canEditLaunch: true, canDeleteLaunch: true };
let mockLocation: { type: string; payload: Record<string, string> };

jest.mock('react-redux', () => ({
  ...jest.requireActual<Record<string, unknown>>('react-redux'),
  useDispatch: () => mockDispatch,
  useStore: () => ({ getState: () => ({ location: mockLocation }) }),
  useSelector: () => 'demo',
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => mockPermissions,
}));

jest.mock('../../editManualLaunchModal', () => ({
  useEditManualLaunchModal: (options: { onSuccess?: () => void; successMessage?: unknown }) => {
    mockEditModalOptions.push(options);
    return { openModal: mockOpenEditModal };
  },
}));

jest.mock('../../deleteManualLaunchModal', () => ({
  useDeleteManualLaunchModal: (options: { onSuccess?: () => void }) => {
    mockDeleteModalOptions.push(options);
    return { openModal: mockOpenDeleteModal };
  },
}));

const mockedFetch = fetch as unknown as jest.Mock;

// enzyme has no type definitions in this project.
type Wrapper = {
  find: (component: unknown) => { prop: (name: string) => unknown; exists: () => boolean };
  unmount: () => void;
};

const render = () =>
  mount(
    createElement(
      IntlProvider,
      { locale: 'en' },
      createElement(LaunchHeaderActions, { launchId: 7, launchName: 'Regression' }),
    ),
  ) as unknown as Wrapper;

const getItems = (wrapper: Wrapper) =>
  (wrapper.find(ActionMenu).prop('actions') as ActionItem[]).filter(
    ({ hasPermission }) => hasPermission !== false,
  );

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('LaunchHeaderActions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEditModalOptions.length = 0;
    mockDeleteModalOptions.length = 0;
    mockPermissions = { canEditLaunch: true, canDeleteLaunch: true };
    mockLocation = {
      type: 'MANUAL_LAUNCH_DETAILS_PAGE',
      payload: { organizationSlug: 'org', projectSlug: 'proj', launchId: '7' },
    };
  });

  test('shows "Edit launch" and a danger "Delete launch" to an Editor', () => {
    const items = getItems(render());

    expect(items.map(({ label, danger }) => [label, Boolean(danger)])).toEqual([
      ['Edit launch', false],
      ['Delete launch', true],
    ]);
  });

  test('is not shown to a Viewer', () => {
    mockPermissions = { canEditLaunch: false, canDeleteLaunch: false };

    expect(render().find('[data-automation-id="manualLaunchActionsButton"]').exists()).toBe(false);
  });

  test('Edit launch loads the launch and opens the edit modal with its fields', async () => {
    mockedFetch.mockResolvedValue({
      id: 7,
      name: 'Regression',
      description: 'Nightly',
      testPlan: { id: 3, name: 'Plan', milestone: { id: 5, name: 'Sprint 1' }, extra: true },
      attributes: [{ key: 'os', value: 'ios' }],
    });
    const items = getItems(render());

    await act(async () => {
      items[0].onClick?.();
      await flush();
    });

    expect(mockedFetch).toHaveBeenCalledWith(
      expect.stringContaining('/launch/manual/7'),
      expect.objectContaining({ signal: expect.any(AbortSignal) as unknown }),
    );
    expect(mockOpenEditModal).toHaveBeenCalledWith({
      id: 7,
      name: 'Regression',
      description: 'Nightly',
      testPlan: { id: 3, name: 'Plan', milestone: { id: 5, name: 'Sprint 1' } },
      attributes: [{ key: 'os', value: 'ios' }],
    });
  });

  test('a failed launch load shows the backend message instead of the modal', async () => {
    mockedFetch.mockRejectedValue({ errorCode: 5000, message: 'Unclassified error' });
    const items = getItems(render());

    await act(async () => {
      items[0].onClick?.();
      await flush();
    });

    expect(mockOpenEditModal).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({ message: 'Unclassified error' }) as unknown,
      }),
    );
  });

  test('leaving the page before the launch is loaded does not open the modal', async () => {
    let resolveFetch: (value: unknown) => void = () => {};
    mockedFetch.mockReturnValue(
      new Promise((resolve) => {
        resolveFetch = resolve;
      }),
    );
    const wrapper = render();
    const items = getItems(wrapper);

    act(() => {
      items[0].onClick?.();
    });
    wrapper.unmount();

    await act(async () => {
      resolveFetch({ id: 7, name: 'Regression', attributes: [] });
      await flush();
    });

    expect(mockOpenEditModal).not.toHaveBeenCalled();
  });

  test('a saved edit shows "Changes have been saved" and reloads the launch in place', () => {
    render();
    const { onSuccess, successMessage } = mockEditModalOptions[mockEditModalOptions.length - 1];

    expect(successMessage).toBe(editManualLaunchMessages.changesSavedSuccess);

    onSuccess?.();

    expect(mockDispatch).toHaveBeenCalledWith(getManualLaunchAction({ launchId: 7, force: true }));
  });

  test('a saved edit does not reload the launch after the user has left its page', () => {
    render();
    mockLocation = { type: 'MANUAL_LAUNCHES_PAGE', payload: { organizationSlug: 'org' } };

    mockEditModalOptions[mockEditModalOptions.length - 1].onSuccess?.();

    expect(mockDispatch).not.toHaveBeenCalled();
  });

  test('Delete launch opens the confirmation without a list reload', () => {
    const items = getItems(render());

    items[1].onClick?.();

    expect(mockOpenDeleteModal).toHaveBeenCalledWith({
      id: 7,
      name: 'Regression',
      refetchList: false,
    });
  });

  test('a confirmed delete redirects to the Manual Launches list', () => {
    render();

    mockDeleteModalOptions[mockDeleteModalOptions.length - 1].onSuccess?.();

    expect(mockDispatch).toHaveBeenCalledWith({
      type: MANUAL_LAUNCHES_PAGE,
      payload: { organizationSlug: 'org', projectSlug: 'proj' },
    });
  });

  test('a delete that finishes after the user has left the launch page does not redirect', () => {
    render();
    mockLocation = {
      type: 'MANUAL_LAUNCH_DETAILS_PAGE',
      payload: { organizationSlug: 'org', projectSlug: 'proj', launchId: '8' },
    };

    mockDeleteModalOptions[mockDeleteModalOptions.length - 1].onSuccess?.();

    expect(mockDispatch).not.toHaveBeenCalled();
  });
});
