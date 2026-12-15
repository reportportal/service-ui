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

import { AZURE_DEV_OPS, EMAIL, JIRA, JIRA_CLOUD, SLACK } from 'common/constants/pluginNames';
import { pluginDocsLinks, MANAGING_PLUGINS_DOCS } from './docsLinks';

// BA B5: three links — managing plugins, the plugin's page, its Global integration section
describe('pluginDocsLinks', () => {
  test('a mapped plugin with a Global section gets all three', () => {
    expect(pluginDocsLinks({ names: [EMAIL] })).toEqual({
      managingPlugins: MANAGING_PLUGINS_DOCS,
      pluginDocs: 'https://reportportal.io/docs/integrations/notifications/EmailServer/',
      globalIntegrations:
        'https://reportportal.io/docs/integrations/notifications/EmailServer/#global-email-server-integration',
    });
  });

  test("the registry's homepage wins for the plugin page, not for the Global anchor", () => {
    const links = pluginDocsLinks({ names: [JIRA], homepage: 'https://example.com/jira' });

    expect(links.pluginDocs).toBe('https://example.com/jira');
    expect(links.globalIntegrations).toBe(
      'https://reportportal.io/docs/integrations/bug-tracking/AtlassianJiraServer/#global-jira-server-integration',
    );
  });

  // until the manifests carry documentation links, an official plugin's homepage is its repo
  test.each([
    'https://github.com/example-org/jira-plugin',
    'https://www.github.com/example-org/jira-plugin',
    'HTTPS://GitHub.com/example-org/jira-plugin',
  ])('a GitHub homepage (%s) gives way to the docs map', (homepage) => {
    expect(pluginDocsLinks({ names: [JIRA], homepage }).pluginDocs).toBe(
      'https://reportportal.io/docs/integrations/bug-tracking/AtlassianJiraServer/',
    );
  });

  test('a homepage on another host that only mentions GitHub is still preferred', () => {
    const homepage = 'https://docs.example.com/github.com/jira';

    expect(pluginDocsLinks({ names: [JIRA], homepage }).pluginDocs).toBe(homepage);
  });

  test('a homepage that is not a web address is ignored', () => {
    expect(pluginDocsLinks({ names: [JIRA], homepage: 'javascript:alert(1)' }).pluginDocs).toBe(
      'https://reportportal.io/docs/integrations/bug-tracking/AtlassianJiraServer/',
    );
  });

  test('no Global section, or one not yet confirmed, leaves the third link out', () => {
    expect(pluginDocsLinks({ names: [SLACK] }).globalIntegrations).toBeNull();
    expect(pluginDocsLinks({ names: [AZURE_DEV_OPS] }).globalIntegrations).toBeNull();
  });

  // the map is keyed by registry id (Plugin-Id), which is also an installed plugin's name on RP6
  test.each([
    ['plugin-bts-jira', 'bug-tracking/AtlassianJiraServer/'],
    ['plugin-bts-jira-cloud', 'bug-tracking/AtlassianJiraCloud/'],
    ['plugin-bts-azure', 'bug-tracking/AzureDevOps/'],
    ['plugin-bts-gitlab', 'bug-tracking/GitLab/'],
    ['plugin-bts-monday', 'bug-tracking/Monday/'],
    ['plugin-bts-rally', 'bug-tracking/Rally/'],
    ['plugin-import-junit', 'import/JUnit/'],
    ['plugin-import-robot', 'import/RobotFramework/'],
    ['plugin-notification-slack', 'notifications/Slack/'],
    ['plugin-notification-telegram', 'notifications/Telegram/'],
    ['plugin-notification-teams', 'notifications/Teams/'],
    ['plugin-other-saucelabs', 'infrastructure-providers/SauceLabs/'],
    ['plugin-other-mobitru', 'infrastructure-providers/Mobitru/'],
    ['plugin-auth-github', 'authorization/GitHub/'],
    ['plugin-auth-ldap', 'authorization/LDAP/'],
    ['plugin-auth-saml', 'authorization/SamlProviders/Overview/'],
    ['email', 'notifications/EmailServer/'],
  ])('%s is mapped', (id, path) => {
    expect(pluginDocsLinks({ names: [id] }).pluginDocs).toBe(
      `https://reportportal.io/docs/integrations/${path}`,
    );
  });

  test.each([
    ['plugin-other-organization', 'getting-started/features/Organizations/'],
    ['plugin-other-testexecution', 'getting-started/features/TestExecutions/'],
    ['plugin-other-qualitygates', 'analysis/quality-gates/'],
  ])('%s is mapped, with no Global link', (id, path) => {
    const links = pluginDocsLinks({ names: [id] });

    expect(links.pluginDocs).toBe(`https://reportportal.io/docs/${path}`);
    expect(links.globalIntegrations).toBeNull();
  });

  test('the registry id is read first, then the installed name', () => {
    expect(pluginDocsLinks({ names: [null, JIRA] }).pluginDocs).toContain('AtlassianJiraServer');
    expect(pluginDocsLinks({ names: [JIRA_CLOUD, JIRA] }).pluginDocs).toContain(
      'AtlassianJiraCloud',
    );
  });

  test('a display name is not a key', () => {
    expect(pluginDocsLinks({ names: ['Jira Server', 'Slack'] }).pluginDocs).toBeNull();
  });

  test('an unknown plugin keeps only the managing-plugins link', () => {
    expect(pluginDocsLinks({ names: ['custom-scanner', null] })).toEqual({
      managingPlugins: MANAGING_PLUGINS_DOCS,
      pluginDocs: null,
      globalIntegrations: null,
    });
  });
});
