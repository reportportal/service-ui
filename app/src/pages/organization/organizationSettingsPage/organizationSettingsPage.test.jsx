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

/* eslint-disable react/prop-types */
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { OrganizationSettingsPage } from './organizationSettingsPage';

jest.mock('pages/inside/common/navigation', () => ({
  Navigation: ({ items }) => (
    <ul>
      {Object.keys(items).map((key) => (
        <li key={key} data-automation-id={`tab-${key}`}>
          {items[key].name}
        </li>
      ))}
    </ul>
  ),
}));
jest.mock('pages/inside/common/header', () => ({ Header: () => null }));
jest.mock('layouts/settingsLayout', () => ({
  SettingsLayout: ({ navigation }) => <div>{navigation}</div>,
}));
jest.mock('components/main/scrollWrapper', () => ({ ScrollWrapper: ({ children }) => children }));
jest.mock('./organizationSettingsAnalyticsWrapper', () => ({
  OrganizationSettingsAnalyticsWrapper: ({ children }) => children,
}));
jest.mock('./content/generalTab', () => ({ GeneralTab: () => null }));
jest.mock('./content/integrationsTab', () => ({ IntegrationsTab: () => null }));
jest.mock('./content/demoDataTab', () => ({ OrganizationDemoDataTab: () => null }));
// the Demo data tab is hidden in the release; the tests switch it on and off
let mockFullPacks = false;
jest.mock('controllers/demoData/constants', () => {
  const actual = jest.requireActual('controllers/demoData/constants');
  return {
    ...actual,
    get DEMO_FULL_PACKS_ENABLED() {
      return mockFullPacks;
    },
  };
});
jest.mock('controllers/plugins', () => ({
  uiExtensionOrganizationSettingsTabsSelector: () => [],
  pluginsLoadingSelector: () => false,
  extensionManifestsLoadPendingSelector: () => false,
}));
let mockOrganizationRole;
jest.mock('controllers/pages', () => ({
  ...jest.requireActual('controllers/pages'),
  settingsTabSelector: () => 'general',
  urlOrganizationSlugSelector: () => 'my-organization',
  querySelector: () => ({}),
  userRolesSelector: () => ({ organizationRole: mockOrganizationRole }),
}));

const render = (userRole, organizationRole) => {
  mockOrganizationRole = organizationRole;
  return mount(
    <Provider store={createStore((state) => state, { user: { info: { userRole } } })}>
      <IntlProvider locale="en" onError={() => {}}>
        <OrganizationSettingsPage />
      </IntlProvider>
    </Provider>,
  );
};

describe('OrganizationSettingsPage', () => {
  describe('with the organization demo data switched on', () => {
    beforeEach(() => {
      mockFullPacks = true;
    });

    test('shows the Demo data tab to an instance administrator', () => {
      expect(render('ADMINISTRATOR').find('[data-automation-id="tab-demoData"]')).toHaveLength(1);
    });

    test('shows the Demo data tab to a manager of the organization', () => {
      expect(render('USER', 'MANAGER').find('[data-automation-id="tab-demoData"]')).toHaveLength(1);
    });

    test('does not show the Demo data tab to a member of the organization', () => {
      expect(render('USER', 'MEMBER').find('[data-automation-id="tab-demoData"]')).toHaveLength(0);
    });

    test('does not show the Demo data tab to a user without a role in the organization', () => {
      expect(render('USER').find('[data-automation-id="tab-demoData"]')).toHaveLength(0);
    });
  });

  describe('with the organization demo data hidden, as in the release', () => {
    beforeEach(() => {
      mockFullPacks = false;
    });

    test('does not show the Demo data tab, also to an instance administrator', () => {
      expect(render('ADMINISTRATOR').find('[data-automation-id="tab-demoData"]')).toHaveLength(0);
    });
  });
});
