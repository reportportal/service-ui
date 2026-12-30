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

import { act, StrictMode } from 'react';
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { SHOW_MODAL } from 'controllers/modal';
import { RUN_DEMO_DATA_JOB } from 'controllers/demoData/constants';
import {
  DEMO_DATA_GENERATE,
  finishDemoDataOperationAction,
  setDemoDataJobAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { createDemoDataTestStore } from 'pages/inside/projectSettingsPageContainer/content/demoDataContent/testStore';
import {
  LaunchesEmptyState,
  OWN_INTEGRATION_URL,
  QUICK_START_GUIDE_URL,
} from './launchesEmptyState';

const mockTrackEvent = jest.fn();
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: mockTrackEvent }) }));
let mockRoles;
jest.mock('controllers/pages', () => ({
  ...jest.requireActual('controllers/pages'),
  userRolesSelector: () => mockRoles,
}));

const PROJECT = 'demo_project';
const ROLES = {
  admin: { userRole: 'ADMINISTRATOR', organizationRole: 'MEMBER', projectRole: 'VIEWER' },
  manager: { userRole: 'USER', organizationRole: 'MANAGER' },
  editor: { userRole: 'USER', organizationRole: 'MEMBER', projectRole: 'EDITOR' },
  viewer: { userRole: 'USER', organizationRole: 'MEMBER', projectRole: 'VIEWER' },
};

let testStore;
let onGenerated;

const render = (strict = false) => {
  const tree = (
    <Provider store={testStore.store}>
      <IntlProvider locale="en" onError={() => {}}>
        <LaunchesEmptyState onGenerated={onGenerated} />
      </IntlProvider>
    </Provider>
  );
  return mount(strict ? <StrictMode>{tree}</StrictMode> : tree);
};

const generateButton = (wrapper) => {
  wrapper.update();
  return wrapper.find('button[data-automation-id="generateDemoDataButton"]');
};
const lastModal = () => {
  const modals = testStore.dispatched(SHOW_MODAL);
  return modals[modals.length - 1]?.payload.activeModal.component;
};
const jobs = () => testStore.dispatched(RUN_DEMO_DATA_JOB).map((action) => action.payload);
const eventsOf = (params) =>
  mockTrackEvent.mock.calls.filter(([event]) =>
    Object.entries(params).every(([key, value]) => event[key] === value),
  );

const confirm = () => {
  act(() => {
    lastModal().props.onConfirm();
  });
};

const endJob = (state) => {
  const { id } = jobs()[jobs().length - 1];
  act(() => {
    testStore.store.dispatch(
      setDemoDataJobAction({ projectKey: PROJECT, job: { id: 'job-1', state } }),
    );
    testStore.store.dispatch(finishDemoDataOperationAction({ projectKey: PROJECT, id }));
  });
};

describe('LaunchesEmptyState', () => {
  beforeEach(() => {
    testStore = createDemoDataTestStore(PROJECT);
    mockTrackEvent.mockReset();
    mockRoles = ROLES.editor;
    onGenerated = jest.fn();
  });

  test.each(['admin', 'manager', 'editor'])('offers demo data to the %s', (role) => {
    mockRoles = ROLES[role];
    const wrapper = render();

    expect(wrapper.text()).toContain('You have no data');
    expect(wrapper.text()).toContain('or generate demo data');
    expect(generateButton(wrapper)).toHaveLength(1);
  });

  test('shows a viewer the links only, without the button and the sentence about demo data', () => {
    mockRoles = ROLES.viewer;
    const wrapper = render();

    expect(wrapper.text()).toContain('You have no data');
    expect(wrapper.text()).not.toContain('demo data');
    expect(generateButton(wrapper)).toHaveLength(0);
    expect(wrapper.find('a[data-automation-id="quickStartGuideLink"]')).toHaveLength(1);
  });

  test('opens both links in a new tab', () => {
    const wrapper = render();
    const guide = wrapper.find('a[data-automation-id="quickStartGuideLink"]');
    const integration = wrapper.find('a[data-automation-id="ownIntegrationLink"]');

    expect(guide.prop('href')).toBe(QUICK_START_GUIDE_URL);
    expect(guide.text()).toBe('Quick start guide');
    expect(integration.prop('href')).toBe(OWN_INTEGRATION_URL);
    expect(integration.text()).toBe('Set up Own Integration');
    [guide, integration].forEach((link) => {
      expect(link.prop('target')).toBe('_blank');
      expect(link.prop('rel')).toBe('noopener noreferrer');
    });
  });

  test('asks before generating, and a cancel starts nothing', () => {
    const wrapper = render();

    generateButton(wrapper).simulate('click');
    const modal = lastModal();

    expect(modal.props.title).toBe('Generate Demo Data');
    expect(modal.props.confirmText).toBe('Generate');
    expect(modal.props.description).toContain('Demo data will be added to this project.');
    expect(modal.props.description).toContain('Auto Pattern-Analysis is turned on');
    expect(jobs()).toHaveLength(0);
  });

  test('generates the quick sample with the pack job after the confirmation', () => {
    const wrapper = render();

    generateButton(wrapper).simulate('click');
    confirm();

    expect(jobs()).toHaveLength(1);
    expect(jobs()[0]).toMatchObject({
      key: PROJECT,
      url: `../api/v1/demo/${PROJECT}/packs/start`,
      method: 'POST',
      successMessage: 'Demo data has been successfully generated',
    });
    // one notification: the job sends no second one
    expect(jobs()[0].infoMessage).toBeUndefined();
    expect(generateButton(wrapper).prop('disabled')).toBe(true);
  });

  test('reloads the launches when the job is done', () => {
    const wrapper = render();
    generateButton(wrapper).simulate('click');
    confirm();

    expect(onGenerated).not.toHaveBeenCalled();
    endJob('DONE');

    expect(onGenerated).toHaveBeenCalledTimes(1);
    expect(generateButton(wrapper).prop('disabled')).toBe(false);
  });

  test('reloads the launches when a generation started before the page was opened ends', () => {
    // started on the Demo Data tab, or on this page before the user left it
    const id = startDemoDataOperation(testStore.store, PROJECT, DEMO_DATA_GENERATE);
    const wrapper = render();

    expect(generateButton(wrapper).prop('disabled')).toBe(true);
    act(() => {
      testStore.store.dispatch(
        setDemoDataJobAction({ projectKey: PROJECT, job: { id: 'job-0', state: 'DONE' } }),
      );
      testStore.store.dispatch(finishDemoDataOperationAction({ projectKey: PROJECT, id }));
    });

    expect(onGenerated).toHaveBeenCalledTimes(1);
  });

  test('does not reload the launches when the job failed', () => {
    const wrapper = render();
    generateButton(wrapper).simulate('click');
    confirm();

    endJob('ROLLED_BACK');

    expect(onGenerated).not.toHaveBeenCalled();
  });

  test('tracks the click on the button, not the confirmation (event 56)', () => {
    const wrapper = render();
    const click = { category: 'launches', element_name: 'button_generate_demo_data' };

    generateButton(wrapper).simulate('click');
    expect(eventsOf(click)).toHaveLength(1);
    expect(eventsOf(click)[0][0]).toMatchObject({
      action: 'click',
      place: 'launches_empty_state',
    });

    confirm();
    expect(eventsOf(click)).toHaveLength(1);
  });

  test('tracks a click on a link with its address (event 57)', () => {
    const wrapper = render();

    wrapper.find('a[data-automation-id="quickStartGuideLink"]').simulate('click');
    wrapper.find('a[data-automation-id="ownIntegrationLink"]').simulate('click');

    expect(eventsOf({ action: 'click', place: 'launches_empty_state' }).map(([e]) => e)).toEqual([
      {
        action: 'click',
        category: 'launches',
        place: 'launches_empty_state',
        link_name: QUICK_START_GUIDE_URL,
      },
      {
        action: 'click',
        category: 'launches',
        place: 'launches_empty_state',
        link_name: OWN_INTEGRATION_URL,
      },
    ]);
  });

  test('tracks the display once (event 58), also when React runs the effects twice', () => {
    const wrapper = render(true);
    act(() => {
      testStore.store.dispatch(
        setDemoDataJobAction({ projectKey: PROJECT, job: { id: 'job-1', state: 'RUNNING' } }),
      );
    });
    wrapper.update();

    expect(eventsOf({ action: 'view_empty_state' }).map(([e]) => e)).toEqual([
      { action: 'view_empty_state', category: 'launches', place: 'launches_empty_state' },
    ]);
  });

  test('tracks the display again when the empty state is shown again', () => {
    render().unmount();
    render();

    expect(eventsOf({ action: 'view_empty_state' })).toHaveLength(2);
  });
});
