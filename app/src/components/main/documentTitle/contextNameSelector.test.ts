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

import { contextNameSelector } from './contextNameSelector';

type State = Parameters<typeof contextNameSelector>[0];

const createState = ({
  payload = {},
  project = {},
  organization = {},
}: {
  payload?: Record<string, string>;
  project?: Record<string, string>;
  organization?: Record<string, string>;
}): State =>
  ({
    location: { payload },
    project: { info: project },
    organizations: { organization: { activeOrganization: organization } },
  }) as unknown as State;

describe('contextNameSelector', () => {
  test('returns project name on project pages', () => {
    const state = createState({
      payload: { organizationSlug: 'demo', projectSlug: 'quality-hub' },
      project: { projectSlug: 'quality-hub', projectName: 'Quality Hub' },
      organization: { slug: 'demo', name: 'ReportPortal Demo' },
    });

    expect(contextNameSelector(state)).toBe('Quality Hub');
  });

  test('returns organization name on organization pages', () => {
    const state = createState({
      payload: { organizationSlug: 'demo' },
      organization: { slug: 'demo', name: 'ReportPortal Demo' },
    });

    expect(contextNameSelector(state)).toBe('ReportPortal Demo');
  });

  test('does not return name of previously opened project or organization', () => {
    expect(
      contextNameSelector(
        createState({
          payload: { organizationSlug: 'demo', projectSlug: 'new-project' },
          project: { projectSlug: 'quality-hub', projectName: 'Quality Hub' },
        }),
      ),
    ).toBe('');
    expect(
      contextNameSelector(
        createState({
          payload: { organizationSlug: 'other' },
          organization: { slug: 'demo', name: 'ReportPortal Demo' },
        }),
      ),
    ).toBe('');
  });

  test('returns empty string on instance pages', () => {
    expect(contextNameSelector(createState({}))).toBe('');
  });
});
