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
  DEMO_DATA_DELETE,
  DEMO_DATA_GENERATE,
  demoWorldKey,
  setDemoDataJobAction,
  setDemoDataStatusFailedAction,
  setDemoWorldStatusAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { createDemoDataTestStore } from 'pages/inside/projectSettingsPageContainer/content/demoDataContent/testStore';
import { OrganizationDemoDataTab } from './organizationDemoDataTab';

const mockTrackEvent = jest.fn();
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: mockTrackEvent }) }));

const ORG_ID = 7;
let testStore;

const world = (extra = {}) => ({
  organization: { id: ORG_ID, name: 'My organization', slug: 'my-organization' },
  generated: false,
  projects: [
    {
      name: 'Demo Quality Hub',
      slug: 'demo-quality-hub',
      pack: 'hero',
      exists: false,
      demo: false,
    },
    {
      name: 'Demo Getting Started',
      slug: 'demo-getting-started',
      pack: 'start',
      exists: false,
      demo: false,
    },
    {
      name: 'Demo Auto-Analyzer',
      slug: 'demo-auto-analyzer',
      pack: 'team',
      exists: false,
      demo: false,
    },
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

const NOTHING = {
  name: 'Demo Quality Hub',
  slug: 'demo-quality-hub',
  pack: 'hero',
  exists: false,
  demo: false,
};
const DEMO_PROJECT = {
  name: 'Demo Auto-Analyzer',
  slug: 'demo-auto-analyzer',
  pack: 'team',
  exists: true,
  demo: true,
};

describe('OrganizationDemoDataTab', () => {
  beforeEach(() => {
    mockTrackEvent.mockClear();
    testStore = createDemoDataTestStore('demo_project', {
      userRole: 'ADMINISTRATOR',
      orgId: ORG_ID,
    });
  });

  test('reads the demo data of the organization and lists its projects', () => {
    const wrapper = render();

    expect(testStore.dispatched(FETCH_DEMO_WORLD_STATUS)[0].payload.orgId).toBe(ORG_ID);

    setWorld(
      world({
        projects: [
          NOTHING,
          { ...NOTHING, name: 'Demo Getting Started', slug: 'demo-getting-started', exists: true },
          DEMO_PROJECT,
        ],
      }),
    );
    wrapper.update();
    const projects = wrapper.find('[data-automation-id="demoWorldProjects"]').first().text();

    expect(projects).toContain('Demo Quality HubWill be created');
    expect(projects).toContain('Demo Getting StartedExists, not demo data');
    expect(projects).toContain('Demo Auto-AnalyzerGenerated');
  });

  test('names the three projects in the description', () => {
    const wrapper = render();
    setWorld(world());
    wrapper.update();

    const text = wrapper.text();
    expect(text).toContain('Demo Quality Hub with the full demo');
    expect(text).toContain('Demo Getting Started with the quick sample');
    expect(text).toContain('No users are created.');
  });

  test('ignores the people that an older server still sends', () => {
    const wrapper = render();
    setWorld(
      world({
        projects: [NOTHING],
        people: [
          { fullName: 'Joyce Byers', email: 'joyce.byers@example.com', exists: true, demo: true },
        ],
      }),
    );
    wrapper.update();

    expect(wrapper.text()).not.toContain('Joyce Byers');
    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(true);
  });

  test('generates the demo data at once, without a confirmation, and sends event #18', () => {
    const wrapper = render();
    setWorld(world());

    const generate = button(wrapper, 'generateDemoWorld');
    expect(generate.text()).toBe('Generate Demo Data');
    generate.simulate('click');

    expect(testStore.dispatched(SHOW_MODAL)).toHaveLength(0);
    expect(jobs()[0]).toMatchObject({
      key: demoWorldKey(ORG_ID),
      url: `../api/v1/demo/world?orgId=${ORG_ID}`,
      method: 'POST',
      successMessage: 'Demo data has been successfully generated',
      orgId: ORG_ID,
    });
    expect(mockTrackEvent).toHaveBeenCalledWith({
      action: 'click',
      category: 'organization_settings',
      place: 'demo_data',
      element_name: 'generate_org_demo_data',
    });
  });

  test('deletes the demo data after a confirmation and sends event #19 on the confirmation', () => {
    const wrapper = render();
    setWorld(world({ projects: [DEMO_PROJECT] }));

    const remove = button(wrapper, 'deleteDemoWorld');
    expect(remove.text()).toBe('Delete Demo Data');
    remove.simulate('click');
    const modal = lastModal();

    expect(modal.props.title).toBe('Delete Demo Data');
    expect(modal.props.confirmText).toBe('Delete');
    expect(modal.props.danger).toBe(true);
    expect(modal.props.description).toContain('demo projects that the generator created');
    expect(modal.props.description).toContain('This cannot be undone.');
    expect(mockTrackEvent).not.toHaveBeenCalled();

    act(() => {
      modal.props.onConfirm();
    });

    expect(jobs()[0]).toMatchObject({
      method: 'DELETE',
      url: `../api/v1/demo/world?orgId=${ORG_ID}`,
      successMessage: 'Demo data has been deleted successfully',
    });
    expect(mockTrackEvent).toHaveBeenCalledWith({
      action: 'click',
      category: 'organization_settings',
      place: 'demo_data',
      modal: 'delete_org_demo_data',
      element_name: 'delete_org_demo_data',
    });
  });

  test('shows every reason that stops the generation, and generate is disabled', () => {
    const wrapper = render();
    const blockers = [
      "The organization already has a project 'Demo Getting Started'. Delete it to generate the demo data.",
      "The organization already has a project 'Demo Quality Hub'. Delete it to generate the demo data.",
    ];
    setWorld(world({ blockers }));
    wrapper.update();

    const shown = wrapper.find('[data-automation-id="demoWorldBlockers"]').first();
    expect(shown.text()).toContain('Demo data cannot be generated now:');
    expect(shown.find('li')).toHaveLength(2);
    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(true);
  });

  test('without demo projects generate is enabled and delete is disabled', () => {
    const wrapper = render();
    setWorld(world());

    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(false);
    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(true);
  });

  test('while a demo project exists, delete is enabled and generate is disabled', () => {
    const wrapper = render();
    // its launches, runs and dashboards may have been deleted by hand: the project still counts
    setWorld(world({ projects: [NOTHING, DEMO_PROJECT] }));

    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(true);
    expect(button(wrapper, 'deleteDemoWorld').prop('disabled')).toBe(false);
  });

  test('generate is disabled when the server says the demo data is there', () => {
    const wrapper = render();
    setWorld(world({ generated: true, projects: [DEMO_PROJECT] }));

    expect(button(wrapper, 'generateDemoWorld').prop('disabled')).toBe(true);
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
      'Creating demo projects',
    );
  });

  test('the steps of a generation of the projects use the project-level labels', () => {
    const wrapper = render();
    setWorld(world());
    act(() => {
      startDemoDataOperation(testStore.store, demoWorldKey(ORG_ID), DEMO_DATA_GENERATE);
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: demoWorldKey(ORG_ID),
          job: { id: 'w', state: 'RUNNING', step: 'launches', launchesDone: 3, launchesTotal: 5 },
        }),
      );
    });
    wrapper.update();

    const progress = wrapper.find('[data-automation-id="demoJobProgress"]').first().text();
    expect(progress).toContain('Writing launches: 3 of 5');
    expect(progress).not.toContain('Quality Hub');
  });

  test.each(['existing projects', 'projects'])(
    'the delete step "%s" is shown as one step',
    (step) => {
      const wrapper = render();
      setWorld(world({ projects: [DEMO_PROJECT] }));
      act(() => {
        startDemoDataOperation(testStore.store, demoWorldKey(ORG_ID), DEMO_DATA_DELETE);
        testStore.store.dispatch(
          setDemoDataJobAction({
            projectKey: demoWorldKey(ORG_ID),
            job: { id: 'w', state: 'RUNNING', step },
          }),
        );
      });
      wrapper.update();

      expect(wrapper.find('[data-automation-id="demoJobProgress"]').first().text()).toContain(
        'Deleting demo projects',
      );
    },
  );

  test('a job that waits in the queue says so', () => {
    const wrapper = render();
    setWorld(world());
    act(() => {
      startDemoDataOperation(testStore.store, demoWorldKey(ORG_ID), DEMO_DATA_GENERATE);
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: demoWorldKey(ORG_ID),
          job: { id: 'w', state: 'QUEUED' },
        }),
      );
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoJobProgress"]').first().text()).toContain(
      'Waiting for the server to start',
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
