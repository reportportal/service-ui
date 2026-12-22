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
import { SHOW_MODAL } from 'controllers/modal/constants';
import { REMOVE_PLUGIN } from 'controllers/plugins/constants';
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
      { name: 'plugin-auth-saml', enabled: true },
    ],
  },
};

const integration = { id: 7, name: 'Jira main', creator: 'admin', creationDate: 1752364800000 };

const render = async (props = {}) => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <Provider store={createStore(() => state)}>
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

  // Installed. Integrations Empty / List (26918:4368, 26918:4369), Single Config (26918:4370)
  // and No Configuration (27360:14585)
  describe('the global block on the plugins page', () => {
    const heading = (wrapper) => wrapper.find('h3.instances-list-title').text();
    const description = (wrapper) => find(wrapper, 'instancesListDescription');

    test('a plugin with many integrations says where they apply', async () => {
      const wrapper = await render({
        describeGlobalIntegrations: true,
        pluginDetails: { metadata: { multiple: true } },
      });

      expect(heading(wrapper)).toBe('Global integrations');
      expect(description(wrapper).text()).toBe(
        'Created at the instance level and applied to all projects, unless organization or project-specific configurations are set.',
      );
    });

    test('a plugin with one integration says it is one per instance', async () => {
      const wrapper = await render({ describeGlobalIntegrations: true });

      expect(heading(wrapper)).toBe('Global integrations');
      expect(description(wrapper).text()).toBe(
        'One configuration per instance, applied to every project unless a project defines its own.',
      );
    });

    // LDAP, SAML and GitHub have no project or organization settings to win over the global ones
    test('an authorization plugin gets the heading but no line about project settings', async () => {
      const single = await render({
        describeGlobalIntegrations: true,
        instanceType: 'plugin-auth-ldap',
        groupType: 'AUTH',
      });
      const multiple = await render({
        describeGlobalIntegrations: true,
        instanceType: 'plugin-auth-saml',
        groupType: 'AUTH',
        pluginDetails: { metadata: { multiple: true } },
      });

      [single, multiple].forEach((wrapper) => {
        expect(heading(wrapper)).toBe('Global integrations');
        expect(description(wrapper)).toHaveLength(0);
      });
    });

    test('a plugin with no settings says so', async () => {
      const wrapper = await render({
        describeGlobalIntegrations: true,
        pluginDetails: { metadata: { isIntegrationsAllowed: false } },
      });

      expect(find(wrapper, 'noConfiguration').text()).toBe(
        'ConfigurationThis plugin has no settings. It starts working as soon as it is installed and enabled.',
      );
      expect(wrapper.find('InstancesList')).toHaveLength(0);
    });

    test('elsewhere the headings and the empty gap stay as they were', async () => {
      const multiple = await render({ pluginDetails: { metadata: { multiple: true } } });
      const none = await render({ pluginDetails: { metadata: { isIntegrationsAllowed: false } } });

      expect(heading(multiple)).toBe('All global  integrations');
      expect(description(multiple)).toHaveLength(0);
      expect(find(none, 'noConfiguration')).toHaveLength(0);
    });
  });

  // the plugins page's body column has no logo gutter; the settings pages keep theirs
  describe('the column', () => {
    const section = (wrapper) => wrapper.find('div.instances-section');

    test('is indented by default', async () => {
      const wrapper = await render();

      expect(section(wrapper).hasClass('full-width')).toBe(false);
    });

    test('takes the whole body column where the page asks for it', async () => {
      const wrapper = await render({ fullWidth: true });

      expect(section(wrapper).hasClass('full-width')).toBe(true);
    });
  });

  // Confirm. Uninstall. Default (27640:17515): the plugin page asks with a dialog of its own
  describe('asking before an uninstall', () => {
    const clickUninstall = async (props) => {
      const dispatched = [];
      const store = createStore((current = state, action) => {
        dispatched.push(action);
        return current;
      });
      let wrapper;
      await act(async () => {
        wrapper = mount(
          <Provider store={store}>
            <IntlProvider locale="en" onError={() => {}}>
              <InstancesSection
                instanceType="jira"
                pluginType="BTS"
                userRole="ADMINISTRATOR"
                onItemClick={() => {}}
                removePluginSuccessCallback={() => {}}
                isGlobal
                {...props}
              />
            </IntlProvider>
          </Provider>,
        );
      });
      wrapper.update();
      act(() => {
        wrapper.find(BigButton).prop('onClick')();
      });

      return (type) => dispatched.filter((action) => action.type === type);
    };

    test('a caller that draws its own question is handed the uninstall to run', async () => {
      const confirmUninstall = jest.fn();
      const of = await clickUninstall({ pluginId: 3, confirmUninstall });

      // asked, not done: no shared dialog, and nothing removed yet
      expect(of(SHOW_MODAL)).toHaveLength(0);
      expect(of(REMOVE_PLUGIN)).toHaveLength(0);
      expect(confirmUninstall).toHaveBeenCalledTimes(1);

      act(() => {
        confirmUninstall.mock.calls[0][0]();
      });
      expect(of(REMOVE_PLUGIN)).toHaveLength(1);
      expect(of(REMOVE_PLUGIN)[0].payload.id).toBe(3);
    });

    test('elsewhere the shared dialog asks, as before', async () => {
      const of = await clickUninstall({ pluginId: 3 });

      expect(of(SHOW_MODAL)).toHaveLength(1);
      expect(of(SHOW_MODAL)[0].payload.activeModal.id).toBe('confirmationModal');
      expect(of(SHOW_MODAL)[0].payload.activeModal.data.title).toBe('Uninstall plugin');
      expect(of(REMOVE_PLUGIN)).toHaveLength(0);
    });
  });
});
