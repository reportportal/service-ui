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
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { fetch } from 'common/utils';
import { INTERNAL } from 'common/constants/accountType';
import { ADMINISTRATOR, USER } from 'common/constants/accountRoles';
import { SHOW_MODAL } from 'controllers/modal/constants';
import { LOGOUT } from 'controllers/auth/constants';
import { SHOW_NOTIFICATION, NOTIFICATION_TYPES } from 'controllers/notification/constants';
import { UserInfo } from './userInfo';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));

const EMAIL = 'user@example.test';

const render = (userRole) => {
  const dispatched = [];
  const store = createStore((state) => state, {
    user: { info: { fullName: 'Test User', email: EMAIL, userRole } },
  });
  const dispatch = store.dispatch;
  store.dispatch = (action) => {
    dispatched.push(action);
    return dispatch(action);
  };
  const wrapper = mount(
    <Provider store={store}>
      <IntlProvider locale="en" onError={() => {}}>
        <UserInfo userId="7" accountType={INTERNAL} />
      </IntlProvider>
    </Provider>,
  );
  return { wrapper, dispatched };
};

const openModal = ({ wrapper, dispatched }) => {
  wrapper.find('.pencil-icon').first().simulate('click');
  return dispatched.find((action) => action.type === SHOW_MODAL).payload.activeModal.data;
};

describe('UserInfo', () => {
  beforeEach(() => {
    fetch.mockReset();
    fetch.mockResolvedValue({});
  });

  test('a user who is not an administrator cannot edit the email', async () => {
    const rendered = render(USER);

    expect(rendered.wrapper.find('.email-line .pencil-icon')).toHaveLength(0);
    const modalData = openModal(rendered);
    expect(modalData.canEditEmail).toBe(false);

    await modalData.onEdit({ name: 'New Name', email: 'other@example.test' });

    expect(fetch).toHaveBeenCalledWith(expect.any(String), {
      method: 'put',
      data: { fullName: 'New Name' },
    });
    expect(rendered.dispatched.some((action) => action.type === LOGOUT)).toBe(false);
  });

  test('an administrator edits the email and is signed out after changing their own', async () => {
    const rendered = render(ADMINISTRATOR);

    expect(rendered.wrapper.find('.email-line .pencil-icon')).toHaveLength(1);
    const modalData = openModal(rendered);
    expect(modalData.canEditEmail).toBe(true);

    await modalData.onEdit({ name: 'Test User', email: 'new@example.test' });

    expect(fetch).toHaveBeenCalledWith(expect.any(String), {
      method: 'put',
      data: { fullName: 'Test User', email: 'new@example.test' },
    });
    expect(rendered.dispatched.some((action) => action.type === LOGOUT)).toBe(true);
  });

  test('an administrator saving the unchanged email stays signed in', async () => {
    const rendered = render(ADMINISTRATOR);
    const modalData = openModal(rendered);

    await modalData.onEdit({ name: 'Renamed', email: EMAIL });

    expect(rendered.dispatched.some((action) => action.type === LOGOUT)).toBe(false);
  });

  const errorNotifications = (dispatched) =>
    dispatched
      .filter(
        (action) =>
          action.type === SHOW_NOTIFICATION &&
          action.payload.type === NOTIFICATION_TYPES.ERROR,
      )
      .map((action) => action.payload.message);

  test('a refused save shows the server message', async () => {
    fetch.mockRejectedValue({ message: 'Email is already in use', status: 409 });
    const rendered = render(ADMINISTRATOR);
    const modalData = openModal(rendered);

    await modalData.onEdit({ name: 'Test User', email: 'taken@example.test' });

    expect(errorNotifications(rendered.dispatched)).toEqual(['Email is already in use']);
    expect(rendered.dispatched.some((action) => action.type === LOGOUT)).toBe(false);
  });

  test('a failed save without a server message shows the generic error', async () => {
    fetch.mockRejectedValue({ status: 500 });
    const rendered = render(USER);
    const modalData = openModal(rendered);

    await modalData.onEdit({ name: 'New Name', email: EMAIL });

    expect(errorNotifications(rendered.dispatched)).toEqual(["Error! Can't save changes"]);
  });
});
