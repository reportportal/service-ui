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

import {
  ORGANIZATION_PLUGIN_PAGE,
  ORGANIZATION_SETTINGS_TAB_PAGE,
  PLUGIN_UI_EXTENSION_ADMIN_PAGE,
  PROJECT_FILTERS_PAGE,
  PROJECT_PLUGIN_PAGE,
  PROJECT_LAUNCHES_PAGE,
  PROJECT_SETTINGS_TAB_PAGE,
  SERVER_SETTINGS_TAB_PAGE,
} from 'controllers/pages/constants';
import { subPageTitleSelector } from './subPageTitleSelector';

const mockExtensions = {
  settingsTabs: [{ name: 'myPluginTab', payload: { name: 'myPluginTab', title: 'My plugin tab' } }],
  organizationSettingsTabs: [{ name: 'orgTab', payload: { name: 'orgTab' } }],
  projectPages: [{ name: 'p', payload: { slug: 'test-reports', title: 'Test reports' } }],
  organizationPages: [{ name: 'o', payload: { name: 'org-dashboards' } }],
  adminPages: [{ name: 'a', payload: { slug: 'licenses', title: 'Licenses' } }],
};

jest.mock('controllers/plugins/uiExtensions/selectors', () => ({
  uiExtensionSettingsTabsSelector: () => mockExtensions.settingsTabs,
  uiExtensionOrganizationSettingsTabsSelector: () => mockExtensions.organizationSettingsTabs,
  uiExtensionProjectPagesSelector: () => mockExtensions.projectPages,
  uiExtensionOrganizationPagesSelector: () => mockExtensions.organizationPages,
  uiExtensionAdminPagesSelector: () => mockExtensions.adminPages,
}));

const createState = (
  type: string,
  payload: Record<string, string | number>,
  launchesFilters: unknown[] = [],
) => ({
  location: { type, payload },
  filters: { launchesFilters },
});

const getId = (result: unknown) => (result as { id?: string })?.id;

describe('subPageTitleSelector', () => {
  // redux-first-router turns numeric URL segments into numbers
  test('returns name of saved filter from URL', () => {
    const state = createState(PROJECT_LAUNCHES_PAGE, { filterId: 12 }, [
      { id: 12, name: 'Smoke failures' },
    ]);

    expect(subPageTitleSelector(state)).toBe('Smoke failures');
  });

  test('returns reserved filter title for all and latest launches', () => {
    expect(
      getId(subPageTitleSelector(createState(PROJECT_LAUNCHES_PAGE, { filterId: 'all' }))),
    ).toBe('LaunchesFilter.all');
    expect(
      getId(subPageTitleSelector(createState(PROJECT_LAUNCHES_PAGE, { filterId: 'latest' }))),
    ).toBe('LaunchesFilter.latest');
  });

  test('returns settings tab title on project, organization and server settings', () => {
    expect(
      getId(
        subPageTitleSelector(
          createState(PROJECT_SETTINGS_TAB_PAGE, { settingsTab: 'notifications' }),
        ),
      ),
    ).toBe('SettingsPage.notifications');
    expect(
      getId(
        subPageTitleSelector(
          createState(ORGANIZATION_SETTINGS_TAB_PAGE, { settingsTab: 'general' }),
        ),
      ),
    ).toBe('OrganizationSettingsPage.general');
    expect(
      getId(
        subPageTitleSelector(createState(SERVER_SETTINGS_TAB_PAGE, { settingsTab: 'features' })),
      ),
    ).toBe('ServerSettingsTabs.features');
  });

  test('returns title of settings tab added by plugin', () => {
    expect(
      subPageTitleSelector(createState(PROJECT_SETTINGS_TAB_PAGE, { settingsTab: 'myPluginTab' })),
    ).toBe('My plugin tab');
    expect(
      subPageTitleSelector(createState(ORGANIZATION_SETTINGS_TAB_PAGE, { settingsTab: 'orgTab' })),
    ).toBe('orgTab');
  });

  test('returns plugin page title like in the sidebar', () => {
    expect(
      subPageTitleSelector(createState(PROJECT_PLUGIN_PAGE, { pluginPage: 'test-reports' })),
    ).toBe('Test reports');
    expect(
      subPageTitleSelector(createState(ORGANIZATION_PLUGIN_PAGE, { pluginPage: 'org-dashboards' })),
    ).toBe('org-dashboards');
    expect(
      subPageTitleSelector(createState(PLUGIN_UI_EXTENSION_ADMIN_PAGE, { pluginPage: 'licenses' })),
    ).toBe('Licenses');
  });

  test('names organization dashboards promo page as in the sidebar', () => {
    expect(
      getId(
        subPageTitleSelector(createState(ORGANIZATION_PLUGIN_PAGE, { pluginPage: 'dashboards' })),
      ),
    ).toBe('OrganizationSidebar.organizationDashboardsBtn');
  });

  test('falls back to plugin page from URL while manifests are loading', () => {
    expect(
      subPageTitleSelector(createState(PROJECT_PLUGIN_PAGE, { pluginPage: 'unknown-page' })),
    ).toBe('unknown-page');
  });

  test('takes numeric plugin page from URL as text', () => {
    mockExtensions.projectPages.push({
      name: 'n',
      payload: { slug: '2024', title: 'Report 2024' },
    });

    expect(subPageTitleSelector(createState(PROJECT_PLUGIN_PAGE, { pluginPage: 2024 }))).toBe(
      'Report 2024',
    );
    expect(subPageTitleSelector(createState(PROJECT_PLUGIN_PAGE, { pluginPage: 5.14 }))).toBe(
      '5.14',
    );

    mockExtensions.projectPages.pop();
  });

  test('returns null for unknown tab and pages without sub-page', () => {
    expect(
      subPageTitleSelector(createState(PROJECT_SETTINGS_TAB_PAGE, { settingsTab: 'unknown' })),
    ).toBeNull();
    expect(subPageTitleSelector(createState(PROJECT_FILTERS_PAGE, {}))).toBeNull();
  });
});
