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

import { MessageDescriptor } from 'react-intl';
import {
  ORGANIZATION_PLUGIN_PAGE,
  ORGANIZATION_SETTINGS_TAB_PAGE,
  PLUGIN_UI_EXTENSION_ADMIN_PAGE,
  PROJECT_LAUNCHES_PAGE,
  PROJECT_PLUGIN_PAGE,
  PROJECT_SETTINGS_TAB_PAGE,
  PROJECT_USERDEBUG_PAGE,
  SERVER_SETTINGS_TAB_PAGE,
} from 'controllers/pages/constants';
import {
  filterIdSelector,
  pageSelector,
  pluginPageSelector,
  settingsTabSelector,
} from 'controllers/pages/selectors';
import {
  uiExtensionAdminPagesSelector,
  uiExtensionOrganizationPagesSelector,
  uiExtensionOrganizationSettingsTabsSelector,
  uiExtensionProjectPagesSelector,
  uiExtensionSettingsTabsSelector,
} from 'controllers/plugins/uiExtensions/selectors';
import { activeFilterSelector } from 'controllers/filter/selectors';
import {
  ACCESS_CONFIGURATION,
  ANALYSIS,
  ANALYTICS,
  DEFECT,
  DEMO_DATA,
  ENVIRONMENTS,
  FEATURES,
  GENERAL,
  INTEGRATIONS,
  LINKS_AND_BRANDING,
  LOG_TYPES,
  NOTIFICATIONS,
  PATTERN_ANALYSIS,
  QUALITY_GATES,
  TEST_DATA,
} from 'common/constants/settingsTabs';
import { ALL, LATEST } from 'common/constants/reservedFilterIds';
import { messages as projectSettingsMessages } from 'pages/inside/projectSettingsPageContainer/messages';
import { messages as organizationSettingsMessages } from 'pages/organization/organizationSettingsPage/messages';
import { messages as serverSettingsMessages } from 'pages/instance/serverSettingsPage/serverSettingsTabs/messages';
import { ORGANIZATION_DASHBOARDS_PAGE_SLUG } from 'controllers/plugins/constants';
import { messages as sidebarMessages } from 'layouts/messages';
import { messages } from './messages';

const PROJECT_SETTINGS_TABS: Record<string, MessageDescriptor> = {
  [GENERAL]: projectSettingsMessages.general,
  [NOTIFICATIONS]: projectSettingsMessages.notifications,
  [INTEGRATIONS]: projectSettingsMessages.integrations,
  [DEFECT]: projectSettingsMessages.defect,
  [ANALYSIS]: projectSettingsMessages.analysis,
  [DEMO_DATA]: projectSettingsMessages.demoData,
  [PATTERN_ANALYSIS]: projectSettingsMessages.patternAnalysis,
  [ENVIRONMENTS]: projectSettingsMessages.environments,
  [TEST_DATA]: projectSettingsMessages.testData,
  [LOG_TYPES]: projectSettingsMessages.logTypes,
  [QUALITY_GATES]: projectSettingsMessages.qualityGates,
};

const ORGANIZATION_SETTINGS_TABS: Record<string, MessageDescriptor> = {
  [GENERAL]: organizationSettingsMessages.general,
  [INTEGRATIONS]: organizationSettingsMessages.integrations,
};

const SERVER_SETTINGS_TABS: Record<string, MessageDescriptor> = {
  [ACCESS_CONFIGURATION]: serverSettingsMessages.accessConfiguration,
  [ANALYTICS]: serverSettingsMessages.statistics,
  [LINKS_AND_BRANDING]: serverSettingsMessages.linksAndBranding,
  [FEATURES]: serverSettingsMessages.features,
};

const RESERVED_FILTERS: Record<string, MessageDescriptor> = {
  [ALL]: messages.allLaunches,
  [LATEST]: messages.latestLaunches,
};

interface UiExtension {
  name?: string;
  payload?: { name?: string; slug?: string; title?: string };
}

// Same title as plugin page / tab has in the sidebar and in settings navigation.
const getExtensionTitle = (extension?: UiExtension) =>
  extension?.payload?.title || extension?.payload?.name || null;

// redux-first-router gives a number for a numeric URL segment, the slug is compared as text
const findPluginPageTitle = (extensions: UiExtension[], pluginPage?: string | number) => {
  const slug = pluginPage === undefined || pluginPage === null ? '' : String(pluginPage);

  return (
    getExtensionTitle(
      extensions.find(({ payload }) => slug === payload?.slug || slug === payload?.name),
    ) ||
    slug ||
    null
  );
};

const findSettingsTabTitle = (extensions: UiExtension[], tab?: string) =>
  getExtensionTitle(extensions.find(({ name }) => name === tab));

/*
 * Part of the page inside a section: launch filter, settings tab, plugin page.
 * Filter is a user entity (its name), tabs are static and translated, plugin titles come from
 * plugin manifests.
 */
export const subPageTitleSelector = (state: unknown): MessageDescriptor | string | null => {
  const page = pageSelector(state) as string | undefined;
  const settingsTab = settingsTabSelector(state) as string | undefined;

  switch (page) {
    case PROJECT_LAUNCHES_PAGE:
    case PROJECT_USERDEBUG_PAGE: {
      const filter = activeFilterSelector(state) as { name?: string } | undefined;
      const filterId = filterIdSelector(state) as string;

      return filter?.name || RESERVED_FILTERS[filterId] || null;
    }
    case PROJECT_SETTINGS_TAB_PAGE:
      return (
        PROJECT_SETTINGS_TABS[settingsTab] ||
        findSettingsTabTitle(uiExtensionSettingsTabsSelector(state) as UiExtension[], settingsTab)
      );
    case ORGANIZATION_SETTINGS_TAB_PAGE:
      return (
        ORGANIZATION_SETTINGS_TABS[settingsTab] ||
        findSettingsTabTitle(
          uiExtensionOrganizationSettingsTabsSelector(state) as UiExtension[],
          settingsTab,
        )
      );
    case PROJECT_PLUGIN_PAGE:
      return findPluginPageTitle(
        uiExtensionProjectPagesSelector(state) as UiExtension[],
        pluginPageSelector(state) as string,
      );
    case ORGANIZATION_PLUGIN_PAGE: {
      const pluginPage = pluginPageSelector(state) as string;
      const extensions = uiExtensionOrganizationPagesSelector(state) as UiExtension[];
      const isDashboardsPromo =
        pluginPage === ORGANIZATION_DASHBOARDS_PAGE_SLUG &&
        !extensions.some(
          ({ payload }) => pluginPage === payload?.slug || pluginPage === payload?.name,
        );

      // without the plugin this page is a promo of organization dashboards, named as in the sidebar
      return isDashboardsPromo
        ? sidebarMessages.organizationDashboards
        : findPluginPageTitle(extensions, pluginPage);
    }
    case PLUGIN_UI_EXTENSION_ADMIN_PAGE:
      return findPluginPageTitle(
        uiExtensionAdminPagesSelector(state) as UiExtension[],
        pluginPageSelector(state) as string,
      );
    case SERVER_SETTINGS_TAB_PAGE:
      return SERVER_SETTINGS_TABS[settingsTab] || null;
    default:
      return null;
  }
};
