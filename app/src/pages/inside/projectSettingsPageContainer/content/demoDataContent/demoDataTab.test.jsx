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
import { fetch } from 'common/utils';
import { SHOW_MODAL } from 'controllers/modal';
import { RUN_DEMO_DATA_JOB, FETCH_DEMO_DATA_STATUS } from 'controllers/demoData/constants';
import {
  DEMO_DATA_GENERATE,
  setDemoDataJobAction,
  setDemoDataKeptAction,
  setDemoDataStatusAction,
  setDemoDataStatusFailedAction,
  startDemoDataOperation,
} from 'controllers/demoData';
import { PROJECT_SETTINGS_DEMO_DATA_EVENTS } from 'analyticsEvents/projectSettingsPageEvents';
import { DemoDataTab } from './demoDataTab';
import { createDemoDataTestStore } from './testStore';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
const mockTrackEvent = jest.fn();
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: mockTrackEvent }) }));
// the Full demo is hidden in the release; the tests switch it on and off
let mockFullPacks = true;
jest.mock('controllers/demoData/constants', () => {
  const actual = jest.requireActual('controllers/demoData/constants');
  return {
    ...actual,
    get DEMO_FULL_PACKS_ENABLED() {
      return mockFullPacks;
    },
  };
});

const PROJECT = 'demo_project';
let testStore;

const render = () =>
  mount(
    <Provider store={testStore.store}>
      <IntlProvider locale="en" onError={() => {}}>
        <DemoDataTab />
      </IntlProvider>
    </Provider>,
  );

const setStatus = (status) =>
  act(() => {
    testStore.store.dispatch(setDemoDataStatusAction({ projectKey: PROJECT, status }));
  });

const packs = () => [{ name: 'start' }, { name: 'hero' }];

const button = (wrapper, pack) => {
  wrapper.update();
  return wrapper.find(`button[data-automation-id="generateDemoPack-${pack}"]`);
};
const deleteButton = (wrapper) => {
  wrapper.update();
  return wrapper.find('button[data-automation-id="deleteDemoDataButton"]');
};
const lastModal = () => {
  const modals = testStore.dispatched(SHOW_MODAL);
  return modals[modals.length - 1]?.payload.activeModal.component;
};
const jobs = () => testStore.dispatched(RUN_DEMO_DATA_JOB).map((action) => action.payload);

describe('DemoDataTab with the Full demo switched on', () => {
  beforeEach(() => {
    mockFullPacks = true;
    testStore = createDemoDataTestStore(PROJECT);
    fetch.mockReset();
  });

  test('offers the quick sample and the full demo, and reads what is in the project', () => {
    const wrapper = render();
    const text = wrapper.text();

    expect(text).toContain('Quick sample');
    expect(text).toContain('Full demo');
    expect(text).toContain('Launches with test results');
    expect(text).toContain(
      'adds 6 defect types and 9 pattern rules, and turns pattern analysis on',
    );
    expect(testStore.dispatched(FETCH_DEMO_DATA_STATUS)[0].payload.projectKey).toBe(PROJECT);
  });

  test('generates the quick sample without asking', () => {
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });

    button(wrapper, 'start').simulate('click');

    expect(testStore.dispatched(SHOW_MODAL)).toHaveLength(0);
    expect(jobs()[0]).toMatchObject({
      key: PROJECT,
      url: `../api/v1/demo/${PROJECT}/packs/start`,
      method: 'POST',
    });
  });

  test('asks before the full demo and says what changes in the project settings', () => {
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });

    button(wrapper, 'hero').simulate('click');
    const modal = lastModal();

    expect(modal.props.title).toBe('Generate Full demo');
    expect(modal.props.description).toContain('6 defect types and 9 pattern rules are added');
    expect(modal.props.description).toContain('already has stay as they are');
    expect(jobs()).toHaveLength(0);

    act(() => {
      modal.props.onConfirm();
    });

    expect(jobs()[0].url).toBe(`../api/v1/demo/${PROJECT}/packs/hero`);
  });

  test('the full demo is offered once the state of the project is read, with no role hint', () => {
    const wrapper = render();

    // what is in the project is not known yet: only the quick sample can be generated
    expect(button(wrapper, 'hero').prop('disabled')).toBe(true);
    expect(button(wrapper, 'start').prop('disabled')).toBe(false);

    // an older server still says who may write the full demo; every role that sees the tab may
    setStatus({
      pack: null,
      job: null,
      packs: [{ name: 'start' }, { name: 'hero', allowed: false }],
    });

    expect(button(wrapper, 'hero').prop('disabled')).toBe(false);
    expect(wrapper.text()).not.toContain('Only organization managers');
  });

  test('sends GA4 event 78 once, on the click of Generate on the full demo, and nothing on confirm', () => {
    mockTrackEvent.mockReset();
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });

    button(wrapper, 'hero').simulate('click');
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
    expect(mockTrackEvent).toHaveBeenCalledWith({
      action: 'click',
      category: 'project_settings',
      place: 'demo_data',
      element_name: 'generate_full_demo_data',
    });

    act(() => {
      lastModal().props.onConfirm();
    });
    expect(jobs()).toHaveLength(1);
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
  });

  test('sends the GA4 event when the quick sample is generated', () => {
    mockTrackEvent.mockReset();
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });

    button(wrapper, 'start').simulate('click');
    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
    expect(mockTrackEvent).toHaveBeenCalledWith(
      PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_GENERATE_DATA_IN_DEMO_DATA_TAB,
    );
  });

  test.each([
    ['hero', 'start', 'replace_quick_sample_demo_data'],
    ['start', 'hero', 'replace_full_demo_data'],
  ])(
    'with the %s pack in the project, Replace with %s sends GA4 event 77 once, on the click',
    (written, pack, elementName) => {
      mockTrackEvent.mockReset();
      const wrapper = render();
      setStatus({ pack: written, job: null, packs: packs() });

      button(wrapper, pack).simulate('click');
      expect(mockTrackEvent).toHaveBeenCalledTimes(1);
      expect(mockTrackEvent).toHaveBeenCalledWith({
        action: 'click',
        category: 'project_settings',
        place: 'demo_data',
        element_name: elementName,
      });

      act(() => {
        lastModal().props.onConfirm();
      });
      expect(jobs()[0].url).toBe(`../api/v1/demo/${PROJECT}/packs/${pack}?replace=true`);
      expect(mockTrackEvent).toHaveBeenCalledTimes(1);
    },
  );

  test('the full demo ends with the success message only', () => {
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });

    button(wrapper, 'hero').simulate('click');
    act(() => {
      lastModal().props.onConfirm();
    });

    expect(jobs()[0]).toMatchObject({
      successMessage: 'Demo data has been successfully generated',
      infoMessage: '',
    });
  });

  test('a replacement ends with the success message only', () => {
    const wrapper = render();
    setStatus({ pack: 'hero', job: null, packs: packs() });

    button(wrapper, 'start').simulate('click');
    act(() => {
      lastModal().props.onConfirm();
    });

    expect(jobs()[0]).toMatchObject({
      url: `../api/v1/demo/${PROJECT}/packs/start?replace=true`,
      successMessage: 'Demo data has been successfully generated',
      infoMessage: '',
    });
  });

  test('offers to replace the pack that is in the project, after a confirmation', () => {
    const wrapper = render();
    setStatus({ pack: 'hero', job: null, packs: packs() });

    expect(button(wrapper, 'hero').text()).toBe('In the project');
    expect(button(wrapper, 'hero').prop('disabled')).toBe(true);
    expect(button(wrapper, 'start').text()).toBe('Replace with Quick sample');

    button(wrapper, 'start').simulate('click');
    const modal = lastModal();

    expect(modal.props.description).toContain('Full demo in the project is deleted first.');

    act(() => {
      modal.props.onConfirm();
    });

    expect(jobs()[0].url).toBe(`../api/v1/demo/${PROJECT}/packs/start?replace=true`);
  });

  test('a confirmation given after another request started sends nothing', () => {
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });

    button(wrapper, 'hero').simulate('click');
    const modal = lastModal();
    button(wrapper, 'start').simulate('click');
    modal.props.onConfirm();

    expect(jobs()).toHaveLength(1);
    expect(jobs()[0].url).toContain('/packs/start');
  });

  test('a second click starts no second job', () => {
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });
    const start = button(wrapper, 'start');

    start.simulate('click');
    start.simulate('click');

    expect(jobs()).toHaveLength(1);
  });

  test('while a job runs, all buttons are disabled and its progress is shown, also after the page is opened again', () => {
    let wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });
    button(wrapper, 'start').simulate('click');
    act(() => {
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: PROJECT,
          job: { id: 'j', state: 'RUNNING', step: 'launches', launchesDone: 3, launchesTotal: 5 },
        }),
      );
    });

    wrapper.unmount();
    wrapper = render();

    expect(button(wrapper, 'start').prop('disabled')).toBe(true);
    expect(button(wrapper, 'hero').prop('disabled')).toBe(true);
    expect(deleteButton(wrapper).prop('disabled')).toBe(true);
    expect(wrapper.find('[data-automation-id="demoJobProgress"]').first().text()).toContain(
      'Writing launches: 3 of 5',
    );
  });

  test('another project is not blocked by a job of this one', () => {
    const wrapper = render();
    act(() => {
      startDemoDataOperation(testStore.store, PROJECT, DEMO_DATA_GENERATE);
    });

    act(() => {
      testStore.openProject('other_project');
    });

    expect(button(wrapper, 'start').prop('disabled')).toBe(false);
    expect(wrapper.find('[data-automation-id="demoJobProgress"]')).toHaveLength(0);
  });

  test('the full demo can be deleted by every role that sees the tab', () => {
    const wrapper = render();
    setStatus({ pack: 'hero', job: null, packs: packs() });

    expect(deleteButton(wrapper).prop('disabled')).toBe(false);
  });

  test('lists the kept objects of the project after a delete', () => {
    const wrapper = render();
    const kept = ["TMS plan 'Release 1': has runs outside the pack"];

    act(() => {
      testStore.store.dispatch(setDemoDataKeptAction({ projectKey: PROJECT, kept }));
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="keptDemoData"]').first().text()).toContain(kept[0]);
  });

  test('a delete reads the status of the project again', async () => {
    fetch.mockResolvedValueOnce({ launches: 1, tms: {}, kept: [] });
    const wrapper = render();
    setStatus({ pack: 'start', job: null, packs: packs() });

    deleteButton(wrapper).simulate('click');
    await act(async () => {
      lastModal().props.onConfirm();
    });

    expect(testStore.dispatched(FETCH_DEMO_DATA_STATUS)).toHaveLength(2);
  });

  test('shows the progress of a delete while it runs', async () => {
    let answerDelete;
    fetch.mockReturnValueOnce(
      new Promise((resolve) => {
        answerDelete = resolve;
      }),
    );
    const wrapper = render();
    setStatus({ pack: 'start', job: null, packs: packs() });

    deleteButton(wrapper).simulate('click');
    await act(async () => {
      lastModal().props.onConfirm();
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoJobProgress"]').first().text()).toContain(
      'Deleting the demo data that is in the project',
    );

    await act(async () => {
      answerDelete({ launches: 1, tms: {}, kept: [] });
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoJobProgress"]')).toHaveLength(0);
  });

  test('offers to read the status again when it could not be read', () => {
    const wrapper = render();
    act(() => {
      testStore.store.dispatch(setDemoDataStatusFailedAction({ key: PROJECT }));
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoDataStatusFailed"]').first().text()).toContain(
      'could not be read',
    );

    button(wrapper, 'start');
    wrapper.find('button[data-automation-id="demoDataStatusRetry"]').simulate('click');

    expect(testStore.dispatched(FETCH_DEMO_DATA_STATUS)).toHaveLength(2);
    wrapper.update();
    expect(wrapper.find('[data-automation-id="demoDataStatusFailed"]')).toHaveLength(0);
  });
  test('a failed read after a good one does not say the full demo is not offered', () => {
    const wrapper = render();
    setStatus({ pack: null, job: null, packs: packs() });
    act(() => {
      testStore.store.dispatch(setDemoDataStatusFailedAction({ key: PROJECT }));
    });
    wrapper.update();
    const text = wrapper.find('[data-automation-id="demoDataStatusFailed"]').first().text();

    expect(text).toContain('The demo data of the project could not be read.');
    expect(text).not.toContain('full demo');
    expect(button(wrapper, 'hero').prop('disabled')).toBe(false);
  });
});

describe('DemoDataTab as in the release, with the Full demo hidden', () => {
  beforeEach(() => {
    mockFullPacks = false;
    testStore = createDemoDataTestStore(PROJECT);
    fetch.mockReset();
  });

  test('offers only the Quick sample, without a time hint, and says how demo names start', () => {
    const wrapper = render();
    const text = wrapper.text();

    expect(text).toContain('Quick sample');
    expect(text).not.toContain('Full demo');
    expect(text).not.toContain('About 10 seconds');
    expect(text).not.toContain('A project holds one of them at a time');
    expect(text).toContain('A pattern rule that marks known failures');
    expect(text).toContain('Names of demo entities start with "Demo".');
    expect(button(wrapper, 'hero')).toHaveLength(0);
  });

  test('without demo data, Generate is on and Delete is off', () => {
    const wrapper = render();
    setStatus({ packs: packs() });

    expect(button(wrapper, 'start').prop('disabled')).toBe(false);
    expect(button(wrapper, 'start').text()).toBe('Generate');
    expect(deleteButton(wrapper).prop('disabled')).toBe(true);
  });

  test('with demo data in the project, Generate is off and says so, and Delete is on', () => {
    const wrapper = render();
    setStatus({ pack: 'start', packs: packs() });

    expect(button(wrapper, 'start').prop('disabled')).toBe(true);
    expect(button(wrapper, 'start').text()).toBe('In the project');
    expect(deleteButton(wrapper).prop('disabled')).toBe(false);
  });

  test('a Full demo in the project also turns Generate off, with nothing to replace', () => {
    const wrapper = render();
    setStatus({ pack: 'hero', packs: packs() });

    expect(button(wrapper, 'start').prop('disabled')).toBe(true);
    // the Quick sample is not what is in the project, so the button names no pack
    expect(button(wrapper, 'start').text()).toBe('Demo data is in the project');
    expect(wrapper.text()).not.toContain('Replace with');
    expect(deleteButton(wrapper).prop('disabled')).toBe(false);
  });

  test('generates without asking, and tells about Auto Pattern-Analysis after the success', () => {
    const wrapper = render();
    setStatus({ packs: packs() });

    button(wrapper, 'start').simulate('click');

    expect(testStore.dispatched(SHOW_MODAL)).toHaveLength(0);
    expect(jobs()[0]).toMatchObject({
      url: `../api/v1/demo/${PROJECT}/packs/start`,
      successMessage: 'Demo data has been successfully generated',
      infoMessage: 'Auto Pattern-Analysis has been turned on in the project',
    });
  });

  test('while a generation runs, both buttons are off and the progress is shown', () => {
    const wrapper = render();
    setStatus({ packs: packs() });
    button(wrapper, 'start').simulate('click');
    act(() => {
      testStore.store.dispatch(
        setDemoDataJobAction({
          projectKey: PROJECT,
          job: { id: 'j', state: 'RUNNING', step: 'library' },
        }),
      );
    });

    expect(button(wrapper, 'start').prop('disabled')).toBe(true);
    expect(deleteButton(wrapper).prop('disabled')).toBe(true);
    expect(wrapper.find('[data-automation-id="demoJobProgress"]')).not.toHaveLength(0);
  });

  test('while a delete runs, both buttons are off', async () => {
    fetch.mockReturnValueOnce(new Promise(() => {}));
    const wrapper = render();
    setStatus({ pack: 'start', packs: packs() });

    deleteButton(wrapper).simulate('click');
    await act(async () => {
      lastModal().props.onConfirm();
    });

    expect(button(wrapper, 'start').prop('disabled')).toBe(true);
    expect(deleteButton(wrapper).prop('disabled')).toBe(true);
  });

  test('a failed status read does not mention the Full demo', () => {
    const wrapper = render();
    act(() => {
      testStore.store.dispatch(setDemoDataStatusFailedAction({ key: PROJECT }));
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="demoDataStatusFailed"]').first().text()).toContain(
      'The demo data of the project could not be read.',
    );
    expect(wrapper.text()).not.toContain('full demo');
  });
});
