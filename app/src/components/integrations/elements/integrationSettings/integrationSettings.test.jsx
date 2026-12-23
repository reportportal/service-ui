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
import { createStore, combineReducers } from 'redux';
import { IntlProvider } from 'react-intl';
import { getTestIntegrationConnection } from 'controllers/plugins/utils';
import { pluginsReducer } from 'controllers/plugins/reducer';
import { updatePluginSuccessAction } from 'controllers/plugins/actionCreators';
import { IntegrationSettings } from './integrationSettings';

jest.mock('controllers/plugins/utils', () => ({
  ...jest.requireActual('controllers/plugins/utils'),
  getTestIntegrationConnection: jest.fn(),
}));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canUpdateSettings: true }),
}));
// the children are not what is asked here, only what they are told
jest.mock('./connectionSection', () => ({ ConnectionSection: () => null }));
jest.mock('./integrationForm', () => ({ IntegrationForm: () => null }));

const JIRA = 'plugin-bts-jira';
const SAML = 'plugin-auth-saml';

const stateWith = (plugins) => ({
  location: { type: 'INSTANCE', payload: {}, query: { subPage: JIRA, id: '7' } },
  user: { info: { userRole: 'ADMINISTRATOR', assignedOrganizations: {}, assignedProjects: {} } },
  plugins: {
    plugins,
    integrations: {
      globalIntegrations: [{ id: 7, name: 'Jira main', integrationType: { name: JIRA } }],
      projectIntegrations: [],
    },
  },
});

// the integration was loaded while the plugin was on, so its nested copy still says so
const staleJira = { id: 7, name: 'Jira main', integrationType: { name: JIRA, enabled: true } };

const editAuthConfig = { onClick: () => {}, content: <p>Link to BTS: https://jira.example</p> };

const render = async (state, data = staleJira, store = createStore(() => state)) => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <Provider store={store}>
        <IntlProvider locale="en" onError={() => {}}>
          <IntegrationSettings
            data={data}
            onUpdate={() => {}}
            goToPreviousPage={() => {}}
            formFieldsComponent={() => null}
            editAuthConfig={editAuthConfig}
            isGlobal
          />
        </IntlProvider>
      </Provider>,
    );
  });
  wrapper.update();

  return wrapper;
};

const hint = (wrapper) => wrapper.find('[data-automation-id="enablePluginToEditHint"]').hostNodes();
const formEditable = (wrapper) => wrapper.find('IntegrationForm').prop('isEditable');

describe('IntegrationSettings of a switched-off plugin', () => {
  beforeEach(() => {
    getTestIntegrationConnection.mockReset();
  });

  test('the plugins list decides, not the copy inside the integration', async () => {
    const check = jest.fn(() => Promise.resolve());
    getTestIntegrationConnection.mockReturnValue(check);

    const wrapper = await render(stateWith([{ name: JIRA, enabled: false, groupType: 'BTS' }]));

    expect(check).not.toHaveBeenCalled();
    expect(wrapper.find('ConnectionSection').prop('statusUnknown')).toBe(true);
  });

  test('Jira is read only while off, and says why', async () => {
    getTestIntegrationConnection.mockReturnValue(jest.fn(() => Promise.resolve()));

    const wrapper = await render(stateWith([{ name: JIRA, enabled: false, groupType: 'BTS' }]));

    expect(formEditable(wrapper)).toBe(false);
    // the pencil opens the same edit, and its Save gets the same 400; the details stay
    expect(wrapper.find('ConnectionSection').prop('editAuthConfig')).toBe(editAuthConfig);
    expect(wrapper.find('ConnectionSection').prop('canEditAuth')).toBe(false);
    expect(hint(wrapper).text()).toBe(
      'The plugin is switched off. Switch it on to change these settings.',
    );
  });

  test('an authorization plugin stays editable while off', async () => {
    const saml = { id: 8, name: 'SAML main', integrationType: { name: SAML, enabled: false } };

    const wrapper = await render(
      stateWith([{ name: SAML, enabled: false, groupType: 'AUTH' }]),
      saml,
    );

    expect(formEditable(wrapper)).toBe(true);
    expect(wrapper.find('ConnectionSection').prop('canEditAuth')).toBe(true);
    expect(hint(wrapper)).toHaveLength(0);
  });

  test('switched on, the connection is tested and the form is editable', async () => {
    const check = jest.fn(() => Promise.resolve());
    getTestIntegrationConnection.mockReturnValue(check);

    const wrapper = await render(stateWith([{ name: JIRA, enabled: true, groupType: 'BTS' }]));

    expect(check).toHaveBeenCalledWith(7);
    expect(formEditable(wrapper)).toBe(true);
    expect(wrapper.find('ConnectionSection').prop('canEditAuth')).toBe(true);
    expect(hint(wrapper)).toHaveLength(0);
  });

  test('enabled, then switched off on the plugin page, then opened: no test, read only', async () => {
    const check = jest.fn(() => Promise.resolve());
    getTestIntegrationConnection.mockReturnValue(check);
    const jira = { type: 'jira', name: JIRA, enabled: true, groupType: 'BTS' };
    const { location, user, plugins } = stateWith([jira]);
    plugins.integrations.globalIntegrations = [staleJira];
    const store = createStore(
      combineReducers({ location: () => location, user: () => user, plugins: pluginsReducer }),
      { location, user, plugins },
    );

    store.dispatch(updatePluginSuccessAction({ ...jira, enabled: false }));
    // the switch reaches the plugins list only, the integration keeps its old copy
    const [integration] = store.getState().plugins.integrations.globalIntegrations;
    expect(integration.integrationType.enabled).toBe(true);

    const wrapper = await render(null, integration, store);

    expect(check).not.toHaveBeenCalled();
    expect(wrapper.find('ConnectionSection').prop('statusUnknown')).toBe(true);
    expect(formEditable(wrapper)).toBe(false);
    expect(wrapper.find('ConnectionSection').prop('editAuthConfig')).toBe(editAuthConfig);
    expect(wrapper.find('ConnectionSection').prop('canEditAuth')).toBe(false);
    expect(hint(wrapper)).toHaveLength(1);
  });
});
