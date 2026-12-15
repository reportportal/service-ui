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
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { InstancesListItem } from './instancesListItem';

const render = async (props = {}) => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <IntlProvider locale="en">
        <ul>
          <InstancesListItem
            id={7}
            title="Jira main"
            creator="admin"
            creationInfo="Jul 13, 2025"
            onClick={() => {}}
            {...props}
          />
        </ul>
      </IntlProvider>,
    );
  });
  wrapper.update();

  return wrapper;
};

const badge = (wrapper) =>
  wrapper.find('[data-automation-id="integrationStatusBadge"]').hostNodes();

// BA B3: Connected / Connection error, from a connection test run when the card is shown
describe('InstancesListItem connection badge', () => {
  test('a passing test is Connected', async () => {
    const testConnection = jest.fn(() => Promise.resolve(true));
    const wrapper = await render({ testConnection });

    expect(testConnection).toHaveBeenCalledWith(7);
    expect(badge(wrapper).text()).toBe('Connected');
  });

  test('an explicit false is a connection error', async () => {
    const wrapper = await render({ testConnection: () => Promise.resolve(false) });

    expect(badge(wrapper).text()).toBe('Connection error');
  });

  test('a failed request is a connection error', async () => {
    const wrapper = await render({ testConnection: () => Promise.reject(new Error('500')) });

    expect(badge(wrapper).text()).toBe('Connection error');
  });

  test('while the test runs there is no verdict yet', async () => {
    const wrapper = await render({ testConnection: () => new Promise(() => {}) });

    expect(badge(wrapper)).toHaveLength(0);
    expect(wrapper.find('[data-automation-id="connectionChecking"]').hostNodes()).toHaveLength(1);
  });

  test('a card nobody asked to test carries no badge', async () => {
    const wrapper = await render();

    expect(badge(wrapper)).toHaveLength(0);
    expect(wrapper.find('[data-automation-id="connectionChecking"]')).toHaveLength(0);
  });

  // BA B6: the creator, not who changed it last
  test('names the creator only', async () => {
    expect((await render()).text()).toContain('admin on Jul 13, 2025');
  });
});
