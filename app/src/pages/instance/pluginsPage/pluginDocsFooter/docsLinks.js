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
  JIRA,
  JIRA_CLOUD,
  AZURE_DEV_OPS,
  GITLAB,
  MONDAY,
  RALLY,
  EMAIL,
  SAUCE_LABS,
  MOBITRU,
  SLACK,
  TELEGRAM,
  TEAMS,
  JUNIT,
  ROBOT_FRAMEWORK,
  GITHUB,
  LDAP,
  SAML,
  ORGANIZATION,
  TEST_EXECUTION,
  QUALITY_GATE,
} from 'common/constants/pluginNames';

/** The same page for every plugin: how plugins are installed, upgraded and downgraded. */
export const MANAGING_PLUGINS_DOCS = 'https://reportportal.io/docs/integrations/ManagePlugins/';

const DOCS = 'https://reportportal.io/docs';

/**
 * Keyed by registry id (Plugin-Id) — on RP6 an installed plugin's `name` is the same id.
 *
 * Where each plugin is documented on reportportal.io, and the anchor of its Global integration
 * section when it has one (BA resolutions of 2026-12-11, B5). This is the documentation site's
 * layout, not registry metadata: the registry's `homepage` takes precedence for the plugin page
 * when it sends one. No anchor where the page has no Global section, and none where the slug is
 * still to be confirmed — a link to a missing anchor would land on the top of the page anyway.
 */
const PLUGIN_DOCS = {
  [JIRA]: {
    page: `${DOCS}/integrations/bug-tracking/AtlassianJiraServer/`,
    globalAnchor: 'global-jira-server-integration',
  },
  [JIRA_CLOUD]: {
    page: `${DOCS}/integrations/bug-tracking/AtlassianJiraCloud/`,
    globalAnchor: 'global-jira-cloud-integration',
  },
  [AZURE_DEV_OPS]: { page: `${DOCS}/integrations/bug-tracking/AzureDevOps/` },
  [GITLAB]: { page: `${DOCS}/integrations/bug-tracking/GitLab/` },
  [MONDAY]: {
    page: `${DOCS}/integrations/bug-tracking/Monday/`,
    globalAnchor: 'global-monday-bts-integration',
  },
  [RALLY]: {
    page: `${DOCS}/integrations/bug-tracking/Rally/`,
    globalAnchor: 'global-rally-integration',
  },
  [EMAIL]: {
    page: `${DOCS}/integrations/notifications/EmailServer/`,
    globalAnchor: 'global-email-server-integration',
  },
  [SAUCE_LABS]: {
    page: `${DOCS}/integrations/infrastructure-providers/SauceLabs/`,
    globalAnchor: 'global-sauce-labs-integration',
  },
  [MOBITRU]: {
    page: `${DOCS}/integrations/infrastructure-providers/Mobitru/`,
    globalAnchor: 'global-mobitru-integration',
  },
  [SLACK]: { page: `${DOCS}/integrations/notifications/Slack/` },
  [TELEGRAM]: { page: `${DOCS}/integrations/notifications/Telegram/` },
  [TEAMS]: { page: `${DOCS}/integrations/notifications/Teams/` },
  [JUNIT]: { page: `${DOCS}/integrations/import/JUnit/` },
  [ROBOT_FRAMEWORK]: { page: `${DOCS}/integrations/import/RobotFramework/` },
  [GITHUB]: { page: `${DOCS}/integrations/authorization/GitHub/` },
  [LDAP]: { page: `${DOCS}/integrations/authorization/LDAP/` },
  [SAML]: { page: `${DOCS}/integrations/authorization/SamlProviders/Overview/` },
  [ORGANIZATION]: { page: `${DOCS}/getting-started/features/Organizations/` },
  [TEST_EXECUTION]: { page: `${DOCS}/getting-started/features/TestExecutions/` },
  [QUALITY_GATE]: { page: `${DOCS}/analysis/quality-gates/` },
};

const GITHUB_HOSTS = ['github.com', 'www.github.com'];

/**
 * A `homepage` worth linking as the plugin's documentation: an http(s) address that is not a
 * GitHub repository. Until the plugin manifests carry real documentation links, an official
 * plugin's `homepage` is its source repository, which is not where an admin learns to set it up.
 */
const isDocsHomepage = (value) => {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) {
    return false;
  }
  try {
    return !GITHUB_HOSTS.includes(new URL(value.trim()).hostname.toLowerCase());
  } catch {
    return false;
  }
};

/**
 * The three footer links for one plugin. The first is always there; the second is the registry's
 * `homepage` when it sent a documentation address (not a GitHub repository), else this map's page, else nothing; the third is the map's
 * page with its Global section anchor, and only when the map has one.
 *
 * @param {{ names: Array<string|null|undefined>, homepage?: string|null }} plugin the plugin's
 *     registry id and its installed name (the same id on RP6), in that order, and the `homepage`
 *     the registry sent
 */
export const pluginDocsLinks = ({ names = [], homepage = null }) => {
  const key = names.find((name) => name && PLUGIN_DOCS[name]);
  const entry = key ? PLUGIN_DOCS[key] : null;

  return {
    managingPlugins: MANAGING_PLUGINS_DOCS,
    pluginDocs: isDocsHomepage(homepage) ? homepage.trim() : entry?.page || null,
    globalIntegrations: entry?.globalAnchor ? `${entry.page}#${entry.globalAnchor}` : null,
  };
};
