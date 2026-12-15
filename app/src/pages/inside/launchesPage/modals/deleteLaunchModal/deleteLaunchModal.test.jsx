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
import { RETENTION_POLICY } from 'common/constants/retentionPolicy';
import DeleteLaunchModal from './deleteLaunchModal';

jest.mock('components/main/modal', () => ({
  withModal: () => (Component) => Component,
  // eslint-disable-next-line react/prop-types
  ModalLayout: ({ children }) => <div>{children}</div>,
}));

const NAME = 'x<form><input type="password"></form>';

const launch = (retentionPolicy) => ({ name: NAME, owner: 'user', retentionPolicy });

const render = (launches) =>
  mount(
    <IntlProvider locale="en">
      <DeleteLaunchModal data={{ launches, confirmDeleteLaunches: jest.fn(), userId: 'user' }} />
    </IntlProvider>,
  );

describe('DeleteLaunchModal', () => {
  // Launches are named by whoever reports them, and the modal is opened by any project member.
  test.each([
    ['a regular launch', [launch(RETENTION_POLICY.REGULAR)]],
    ['an important launch', [launch(RETENTION_POLICY.IMPORTANT)]],
    [
      'an important launch among regular ones',
      [launch(RETENTION_POLICY.IMPORTANT), launch(RETENTION_POLICY.REGULAR)],
    ],
  ])('shows the name of %s as text', (_, launches) => {
    const wrapper = render(launches);

    expect(wrapper.text()).toContain(NAME);
    expect(wrapper.find('form')).toHaveLength(0);
    expect(wrapper.find('input')).toHaveLength(0);
  });
});
