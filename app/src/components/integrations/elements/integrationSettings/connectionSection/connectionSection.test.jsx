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
import { ConnectionSection } from './connectionSection';

const state = {
  plugins: { plugins: [], integrations: { globalIntegrations: [], projectIntegrations: [] } },
};

const editAuthConfig = {
  onClick: () => {},
  content: <p data-automation-id="authDetails">Link to BTS: https://jira.example</p>,
};

const render = (props) =>
  mount(
    <Provider store={createStore(() => state)}>
      <IntlProvider locale="en" onError={() => {}}>
        <ConnectionSection
          onRemoveIntegration={() => {}}
          pluginName="plugin-bts-jira"
          data={{ id: 7, name: 'Jira main', creator: 'admin', integrationType: { details: {} } }}
          editAuthConfig={editAuthConfig}
          isEditable
          {...props}
        />
      </IntlProvider>
    </Provider>,
  );

const pencil = (wrapper) => wrapper.find('[data-automation-id="editIntegrationIcon"]').hostNodes();
const bin = (wrapper) => wrapper.find('[data-automation-id="deleteIntegrationIcon"]').hostNodes();
const details = (wrapper) => wrapper.find('[data-automation-id="authDetails"]').hostNodes();

describe('ConnectionSection', () => {
  test('shows the auth details with the pencil by default', () => {
    const wrapper = render();

    expect(details(wrapper)).toHaveLength(1);
    expect(pencil(wrapper)).toHaveLength(1);
    expect(bin(wrapper)).toHaveLength(1);
  });

  test('without edit rights keeps the auth details and Delete, hides only the pencil', () => {
    const wrapper = render({ canEditAuth: false });

    expect(details(wrapper).text()).toBe('Link to BTS: https://jira.example');
    expect(pencil(wrapper)).toHaveLength(0);
    expect(bin(wrapper)).toHaveLength(1);
  });
});
