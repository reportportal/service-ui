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
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { getTestIntegrationConnection } from 'controllers/plugins/utils';
import { BigButton } from 'components/buttons/bigButton';
import { InstancesSection } from './instancesSection';

jest.mock('controllers/plugins/utils', () => ({
  ...jest.requireActual('controllers/plugins/utils'),
  getTestIntegrationConnection: jest.fn(),
}));

const state = {
  location: { payload: {} },
  user: { info: { userRole: 'ADMINISTRATOR', assignedOrganizations: {}, assignedProjects: {} } },
  plugins: {
    plugins: [
      { name: 'jira', enabled: true },
      { name: 'email', enabled: true },
      { name: 'plugin-auth-ldap', enabled: true },
    ],
  },
};

const integration = { id: 7, name: 'Jira main', creator: 'admin', creationDate: 1752364800000 };

const render = async (props = {}, storeState = state) => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <Provider store={createStore(() => storeState)}>
        <IntlProvider locale="en" onError={() => {}}>
          <InstancesSection
            instanceType="jira"
            pluginType="BTS"
            userRole="ADMINISTRATOR"
            onItemClick={() => {}}
            removePluginSuccessCallback={() => {}}
            globalIntegrations={[integration]}
            isGlobal
            {...props}
          />
        </IntlProvider>
      </Provider>,
    );
  });
  wrapper.update();

  return wrapper;
};

const find = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`).hostNodes();

describe('InstancesSection', () => {
  // console.error is a thrown error under jestsetup; this component requires a prop no caller
  // passes, which is not what these tests are about
  let consoleError;
  beforeAll(() => {
    consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterAll(() => consoleError.mockRestore());

  beforeEach(() => {
    getTestIntegrationConnection.mockReset();
  });

  // BA B3
  describe('connection badges on the plugin page', () => {
    test('each global integration is tested at instance level and badged', async () => {
      const test = jest.fn(() => Promise.reject(new Error('refused')));
      getTestIntegrationConnection.mockReturnValue(test);

      const wrapper = await render({ checkConnections: true });

      expect(getTestIntegrationConnection).toHaveBeenCalledWith({
        pluginName: 'jira',
        context: {},
      });
      expect(test).toHaveBeenCalledWith(7);
      expect(find(wrapper, 'integrationStatusBadge').text()).toBe('Connection error');
    });

    test('not asked for, nothing is tested', async () => {
      const wrapper = await render();

      expect(getTestIntegrationConnection).not.toHaveBeenCalled();
      expect(find(wrapper, 'integrationStatusBadge')).toHaveLength(0);
    });

    test('a plugin that does not implement the test gets no badge, not a red one', async () => {
      const wrapper = await render({ checkConnections: true, instanceType: 'plugin-auth-ldap' });

      expect(getTestIntegrationConnection).not.toHaveBeenCalled();
      expect(find(wrapper, 'integrationStatusBadge')).toHaveLength(0);
    });
  });

  // Installed. Disabled (27360:14619): switching off is not uninstalling
  describe('a plugin that is switched off', () => {
    const switchedOff = {
      ...state,
      plugins: { plugins: [{ name: 'jira', enabled: false }] },
    };
    const integrations = (wrapper) => wrapper.find('InstancesList');

    test('on the plugin page its configuration stays, without a connection check', async () => {
      const test = jest.fn(() => Promise.resolve());
      getTestIntegrationConnection.mockReturnValue(test);

      const wrapper = await render(
        { checkConnections: true, keepConfigurationWhenDisabled: true },
        switchedOff,
      );

      expect(integrations(wrapper)).not.toHaveLength(0);
      expect(test).not.toHaveBeenCalled();
      // the card's one badge says the plugin is off, not whether it connects
      expect(find(wrapper, 'integrationStatusBadge').text()).toBe('Disabled');
    });

    const addButton = (wrapper) =>
      wrapper.find('GhostButton').filterWhere((node) => node.text().includes('Create Integration'));

    test('a plugin with a built-in form can still be configured', async () => {
      const emailOff = { ...state, plugins: { plugins: [{ name: 'email', enabled: false }] } };
      const props = { instanceType: 'email', keepConfigurationWhenDisabled: true };
      const onItemClick = jest.fn();
      const wrapper = await render({ ...props, onItemClick }, emailOff);

      wrapper.find('li').first().simulate('click');

      expect(onItemClick).toHaveBeenCalled();

      const empty = await render({ ...props, globalIntegrations: [] }, emailOff);
      expect(addButton(empty)).toHaveLength(1);
    });

    // A UI extension's form is loaded only while its plugin is on, so creating or opening one would
    // land on "Configuration form is not available" or an empty page.
    describe('a plugin whose form comes from a UI extension', () => {
      const extensionOff = {
        ...state,
        plugins: { plugins: [{ name: 'acme-tms', enabled: false }] },
      };
      const props = { instanceType: 'acme-tms', keepConfigurationWhenDisabled: true };

      test('its integrations are listed but not opened', async () => {
        const onItemClick = jest.fn();
        const wrapper = await render({ ...props, onItemClick }, extensionOff);

        expect(wrapper.find('li')).toHaveLength(1);
        wrapper.find('li').first().simulate('click');

        expect(onItemClick).not.toHaveBeenCalled();
        expect(find(wrapper, 'integrationStatusBadge').text()).toBe('Disabled');
      });

      test('no integration can be created', async () => {
        const wrapper = await render({ ...props, globalIntegrations: [] }, extensionOff);

        expect(addButton(wrapper)).toHaveLength(0);
      });

      test('switched on, both work as before', async () => {
        const onItemClick = jest.fn();
        const on = { ...state, plugins: { plugins: [{ name: 'acme-tms', enabled: true }] } };
        const wrapper = await render({ ...props, onItemClick }, on);

        wrapper.find('li').first().simulate('click');

        expect(onItemClick).toHaveBeenCalled();
        expect(find(wrapper, 'integrationStatusBadge')).toHaveLength(0);
      });
    });

    test('elsewhere the configuration is hidden as before', async () => {
      const wrapper = await render({}, switchedOff);

      expect(integrations(wrapper)).toHaveLength(0);
    });
  });

  // BA D3
  describe('a core plugin', () => {
    test('on the plugin page: the explanation alone, no button, no tooltip', async () => {
      const wrapper = await render({ instanceType: 'email', coreUninstallAsText: true });

      expect(wrapper.find(BigButton)).toHaveLength(0);
      expect(find(wrapper, 'uninstallPluginNote').text()).toBe(
        'This plugin is part of the ReportPortal core and cannot be uninstalled. You can switch it off instead.',
      );
    });

    test('elsewhere the disabled action stays as it was', async () => {
      const wrapper = await render({ instanceType: 'email' });

      expect(wrapper.find(BigButton).prop('disabled')).toBe(true);
    });

    test('an ordinary plugin keeps its Uninstall button', async () => {
      const wrapper = await render({ coreUninstallAsText: true });

      expect(wrapper.find(BigButton)).toHaveLength(1);
    });
  });
});
