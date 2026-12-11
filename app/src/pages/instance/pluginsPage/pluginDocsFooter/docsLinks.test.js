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

import { AZURE_DEV_OPS, EMAIL, JIRA, SLACK } from 'common/constants/pluginNames';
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

  test('a homepage that is not a web address is ignored', () => {
    expect(pluginDocsLinks({ names: [JIRA], homepage: 'javascript:alert(1)' }).pluginDocs).toBe(
      'https://reportportal.io/docs/integrations/bug-tracking/AtlassianJiraServer/',
    );
  });

  test('no Global section, or one not yet confirmed, leaves the third link out', () => {
    expect(pluginDocsLinks({ names: [SLACK] }).globalIntegrations).toBeNull();
    expect(pluginDocsLinks({ names: [AZURE_DEV_OPS] }).globalIntegrations).toBeNull();
  });

  test('the local name is read first, then the registry id', () => {
    expect(pluginDocsLinks({ names: ['jira', JIRA] }).pluginDocs).toContain('AtlassianJiraServer');
  });

  test('an unknown plugin keeps only the managing-plugins link', () => {
    expect(pluginDocsLinks({ names: ['custom-scanner', null] })).toEqual({
      managingPlugins: MANAGING_PLUGINS_DOCS,
      pluginDocs: null,
      globalIntegrations: null,
    });
  });
});
