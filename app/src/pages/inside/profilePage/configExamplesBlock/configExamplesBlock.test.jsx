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
import { ConfigExamplesBlock } from './configExamplesBlock';

const PROJECT_KEY = 'my-org.my-project';
const PLACEHOLDER = '<projectKey from Project settings > General>';
const NOTE = 'NOTE: <API_KEY> should be replaced with corresponding apiKey from API KEYS tab.';

const getProjectLines = (projectKey) => [
  ['Java', [`rp.project = ${projectKey}`]],
  [
    'Python',
    [
      `rp_project = ${projectKey}`,
      `--variable RP_PROJECT:"${projectKey}" \\`,
      `project = ${projectKey}`,
    ],
  ],
  ['.net', [`"project": "${projectKey}",`]],
  ['NodeJS', [`project: "${projectKey}",`]],
  ['Ruby', [`project: ${projectKey}`]],
];

// the project stays in the store after leaving it, whatever level the profile is opened at
const render = (payload, activeOrganization = { id: 1, slug: 'my-org' }) =>
  mount(
    <Provider
      store={createStore((state) => state, {
        location: { payload },
        organizations: { organization: { activeOrganization } },
        project: {
          info: { projectKey: PROJECT_KEY, projectSlug: 'my-project', organizationId: 1 },
        },
      })}
    >
      <ConfigExamplesBlock />
    </Provider>,
  );

const openTab = (wrapper, name) =>
  wrapper
    .find('button')
    .filterWhere((button) => button.text() === name)
    .simulate('click');

const getLines = (wrapper) => wrapper.find('p').map((line) => line.text());

const expectProjectLines = (wrapper, projectKey) => {
  getProjectLines(projectKey).forEach(([tab, projectLines]) => {
    openTab(wrapper, tab);

    expect(getLines(wrapper)).toEqual(expect.arrayContaining(projectLines));
    expect(wrapper.text()).toContain('<API_KEY>');
    expect(wrapper.text()).toContain(window.location.origin);
    expect(wrapper.find('.note').text()).toBe(NOTE);
  });
};

describe('ConfigExamplesBlock', () => {
  test('shows language tabs in order with Java opened by default', () => {
    const wrapper = render({});

    expect(wrapper.find('button').map((button) => button.text())).toEqual([
      'Java',
      'Python',
      '.net',
      'NodeJS',
      'Ruby',
    ]);
    expect(getLines(wrapper)).toContain('rp.launch = Java launch');
  });

  test('fills in the current project key in every snippet on the project level', () => {
    const wrapper = render({ organizationSlug: 'my-org', projectSlug: 'my-project' });

    expectProjectLines(wrapper, PROJECT_KEY);
  });

  test.each([
    ['organization', { organizationSlug: 'my-org' }],
    ['instance', {}],
  ])('shows the self-describing placeholder in every snippet on the %s level', (level, payload) => {
    const wrapper = render(payload);

    expectProjectLines(wrapper, PLACEHOLDER);
    expect(wrapper.text()).not.toContain(PROJECT_KEY);
  });

  test.each([
    [
      'another project of the same organization',
      { organizationSlug: 'my-org', projectSlug: 'other-project' },
      { id: 1, slug: 'my-org' },
    ],
    [
      'a project with the same slug while its organization is loading',
      { organizationSlug: 'other-org', projectSlug: 'my-project' },
      { id: 1, slug: 'my-org' },
    ],
    [
      'a project with the same slug after its organization is loaded',
      { organizationSlug: 'other-org', projectSlug: 'my-project' },
      { id: 2, slug: 'other-org' },
    ],
  ])('does not show the key of the previous project for %s', (name, payload, organization) => {
    const wrapper = render(payload, organization);

    expectProjectLines(wrapper, PLACEHOLDER);
  });
});
