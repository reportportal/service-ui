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

import { fetch } from 'common/utils';
import { buildPluginCommandRQ, getTestIntegrationConnection } from './utils';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));

const PROJECT = { projectId: 11, projectKey: 'org_project', organizationId: 5 };

describe('buildPluginCommandRQ', () => {
  test('sends the project and its organization when a project is known', () => {
    expect(
      buildPluginCommandRQ({ integrationId: 3, ...PROJECT, arguments: { term: 'a' } }),
    ).toEqual({
      context: { integration_id: 3, project_id: 11, org_id: 5 },
      arguments: { term: 'a' },
    });
  });

  test('sends the project also for a global integration, so the role there is checked', () => {
    expect(buildPluginCommandRQ({ integrationId: 3, isGlobal: true, ...PROJECT }).context).toEqual({
      integration_id: 3,
      project_id: 11,
      org_id: 5,
    });
  });

  test('sends the organization when there is no project', () => {
    expect(buildPluginCommandRQ({ integrationId: 3, organizationId: 5 }).context).toEqual({
      integration_id: 3,
      org_id: 5,
    });
  });

  test('sends no scope when neither is known', () => {
    expect(buildPluginCommandRQ({ arguments: { userId: 7 } })).toEqual({
      context: { integration_id: undefined },
      arguments: { userId: 7 },
    });
  });
});

describe('getTestIntegrationConnection', () => {
  beforeEach(() => {
    fetch.mockReset();
    fetch.mockResolvedValue({});
  });

  test('tests a global integration in the current project', () => {
    getTestIntegrationConnection({ pluginName: 'jira', isGlobal: true, context: PROJECT })(3);

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('plugins/jira/commands/testConnection'),
      {
        method: 'POST',
        data: { context: { integration_id: 3, project_id: 11, org_id: 5 }, arguments: {} },
      },
    );
  });

  test('tests in the organization on organization level', () => {
    getTestIntegrationConnection({
      pluginName: 'jira',
      isOrganizational: true,
      context: PROJECT,
    })(3);

    expect(fetch.mock.calls[0][1].data.context).toEqual({ integration_id: 3, org_id: 5 });
  });
});
