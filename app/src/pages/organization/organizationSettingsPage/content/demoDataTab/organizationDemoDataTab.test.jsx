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

import { act } from 'react';
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { SHOW_MODAL } from 'controllers/modal';
import { FETCH_DEMO_WORLD_STATUS, RUN_DEMO_DATA_JOB } from 'controllers/demoData/constants';
import {
  DEMO_DATA_GENERATE,
  demoWorldKey,
  setDemoDataJobAction,
  setDemoDataStatusFailedAction,
  setDemoWorldStatusAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { createDemoDataTestStore } from 'pages/inside/projectSettingsPageContainer/content/demoDataContent/testStore';
import { OrganizationDemoDataTab } from './organizationDemoDataTab';

const ORG_ID = 7;
let testStore;

const world = (extra = {}) => ({
  organization: { id: ORG_ID, name: 'My organization', slug: 'my-organization' },
  generated: false,
  projects: [
    { name: 'Quality Hub', slug: 'quality-hub', pack: 'hero', exists: false, demo: false },
    { name: 'Getting Started', slug: 'getting-started', pack: 'start', exists: true, demo: false },
    { name: 'Auto-Analyzer', slug: 'auto-analyzer', pack: 'team', exists: true, demo: true },
  ],
  blockers: [],
  job: null,
  ...extra,
});

const render = () =>
  mount(
    <Provider store={testStore.store}>
      <IntlProvider locale="en" onError={() => {}}>
        <OrganizationDemoDataTab />
      </IntlProvider>
    </Provider>,
  );

const setWorld = (status) =>
  act(() => {
    testStore.store.dispatch(setDemoWorldStatusAction({ orgId: ORG_ID, status }));
  });

const button = (wrapper, id) => {
  wrapper.update();
  return wrapper.find(`button[data-automation-id="${id}"]`);
};
const lastModal = () => {
  const modals = testStore.dispatched(SHOW_MODAL);
  return modals[modals.length - 1].payload.activeModal.component;
};
const jobs = () => testStore.dispatched(RUN_DEMO_DATA_JOB).map((action) => action.payload);

describe('OrganizationDemoDataTab', () => {
  beforeEach(() => {
    testStore = createDemoDataTestStore('demo_project', {
      userRole: 'ADMINISTRATOR',
      orgId: ORG_ID,
    });
  });

  test('reads the world of the organization and lists its projects', () => {
    const wrapper = render();

    expect(testStore.dispatched(FETCH_DEMO_WORLD_STATUS)[0].payload.orgId).toBe(ORG_ID);

    setWorld(world());
    wrapper.update();
    const projects = wrapper.find('[data-automation-id="demoWorldProjects"]').first().text();

    expect(projects).toContain('Quality HubWill be created');
    expect(projects).toContain('Getting StartedExists, not demo data');
    expect(projects).toContain('Auto-AnalyzerGenerated');
  });

  test('ignores the people that an older server still sends', () => {
    const wrapper = render();
    setWorld(
      world({
        projects: [
          { name: 'Quality Hub', slug: 'quality-hub', pack: 'hero', exists: false, demo: false },
        ],
        people: [
          { fullName: 'Joyce Byers', email: 'joyce.byers@example.com', exists: true, demo: true },
        ],
      }),
    );
    wrapper.update();

    expect(wrapper.text()).not.toContain('Joyce Byers');
    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(true);
  });

  test('generates the world after a confirmation', () => {
    const wrapper = render();
    setWorld(world());

    button(wrapper, 'generateDemoWorld').simulate('click');
    const modal = lastModal();

    expect(modal.props.title).toBe('Generate Demo World');
    expect(jobs()).toHaveLength(0);

    act(() => {
      modal.props.onConfirm();
    });

    expect(jobs()[0]).toMatchObject({
      key: demoWorldKey(ORG_ID),
      url: `../api/v1/demo/world?orgId=${ORG_ID}`,
      method: 'POST',
      orgId: ORG_ID,
    });
  });

  test('deletes the world after a confirmation that it cannot be undone', () => {
    const wrapper = render();
    setWorld(world());

    button(wrapper, 'deleteDemoWorld').simulate('click');
    const modal = lastModal();

    expect(modal.props.danger).toBe(true);
    expect(modal.props.description).toContain('This cannot be undone.');

    act(() => {
      modal.props.onConfirm();
    });

    expect(jobs()[0]).toMatchObject({
      method: 'DELETE',
      url: `../api/v1/demo/world?orgId=${ORG_ID}`,
    });
  });

  test('shows what stops the generation, and generate is disabled', () => {
    const wrapper = render();
    const blocker = "Project 'Getting Started' exists already in the organization.";
    setWorld(world({ blockers: [blocker] }));
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoWorldBlockers"]').first().text()).toContain(
      blocker,
    );
    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(true);
  });

  test('generate is disabled when the world is there, delete when nothing of it is there', () => {
    const wrapper = render();
    setWorld(world({ generated: true }));

    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(true);
    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(false);

    setWorld(
      world({
        projects: [
          { name: 'Quality Hub', slug: 'quality-hub', pack: 'hero', exists: false, demo: false },
        ],
      }),
    );

    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(true);
  });

  test('while a world job runs, both buttons are disabled and its progress is shown; its notes after it ends', () => {
    const wrapper = render();
    setWorld(world());
    act(() => {
      startDemoDataOperation(testStore.store, demoWorldKey(ORG_ID), DEMO_DATA_GENERATE);
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: demoWorldKey(ORG_ID),
          job: { id: 'w', state: 'RUNNING', step: 'projects' },
        }),
      );
    });

    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(true);
    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(true);
    expect(wrapper.find('[data-automation-id="demoJobProgress"]').first().text()).toContain(
      'Working: projects',
    );
  });

  test('shows the notes of the last finished job', () => {
    const wrapper = render();
    setWorld(world());
    act(() => {
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: demoWorldKey(ORG_ID),
          job: { id: 'w', state: 'DONE', notes: ["Project 'Quality Hub' keeps its other data."] },
        }),
      );
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoWorldNotes"]').first().text()).toContain(
      'keeps its other data',
    );
  });

  test('offers to read the world again when it could not be read', () => {
    const wrapper = render();
    act(() => {
      testStore.store.dispatch(setDemoDataStatusFailedAction({ key: demoWorldKey(ORG_ID) }));
    });

    button(wrapper, 'demoWorldStatusRetry').simulate('click');

    expect(testStore.dispatched(FETCH_DEMO_WORLD_STATUS)).toHaveLength(2);
    wrapper.update();
    expect(wrapper.find('[data-automation-id="demoWorldStatusFailed"]')).toHaveLength(0);
  });

  test('a world job that starts does not show the job of the earlier one', () => {
    const wrapper = render();
    setWorld(world());
    act(() => {
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: demoWorldKey(ORG_ID),
          job: { id: 'w', state: 'DONE', step: 'projects' },
        }),
      );
      startDemoDataOperation(testStore.store, demoWorldKey(ORG_ID), DEMO_DATA_GENERATE);
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoJobProgress"]').first().text()).toContain(
      'Waiting for the server to start',
    );
  });

  test('offers to read the world again also when the lists of an earlier read are shown', () => {
    const wrapper = render();
    setWorld(world());
    act(() => {
      testStore.store.dispatch(setDemoDataStatusFailedAction({ key: demoWorldKey(ORG_ID) }));
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoWorldProjects"]').exists()).toBe(true);
    expect(wrapper.find('[data-automation-id="demoWorldStatusFailed"]').first().text()).toContain(
      'could not be read',
    );

    button(wrapper, 'demoWorldStatusRetry').simulate('click');

    expect(testStore.dispatched(FETCH_DEMO_WORLD_STATUS)).toHaveLength(2);
  });
});
