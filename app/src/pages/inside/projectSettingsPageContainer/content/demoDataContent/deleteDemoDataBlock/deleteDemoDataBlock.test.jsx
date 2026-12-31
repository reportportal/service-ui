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
import { DeleteConfirmationModal } from 'components/deleteConfirmationModal';
import { SHOW_MODAL } from 'controllers/modal';
import {
  NOTIFICATION_TYPES,
  SHOW_DEFAULT_ERROR_NOTIFICATION,
  SHOW_NOTIFICATION,
} from 'controllers/notification/constants';
import {
  demoDataKeptSelector,
  demoDataOperationSelector,
  setDemoDataStatusAction,
} from 'controllers/demoData';
import { PROJECT_SETTINGS_DEMO_DATA_EVENTS } from 'analyticsEvents/projectSettingsPageEvents';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';
import { createDemoDataTestStore } from '../testStore';

let testStore;

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
const mockTrackEvent = jest.fn();
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: mockTrackEvent }) }));

const emptyResult = {
  launches: 0,
  dashboards: 0,
  filters: 0,
  patterns: 0,
  subtypes: 0,
  tms: { runs: 0, plans: 0, milestones: 0, cases: 0, folders: 0 },
  kept: [],
};

const fullResult = {
  launches: 5,
  dashboards: 1,
  filters: 1,
  patterns: 1,
  subtypes: 0,
  tms: { runs: 3, plans: 1, milestones: 1, cases: 25, folders: 4 },
  kept: [],
};

const render = () =>
  mount(
    <Provider store={testStore.store}>
      <IntlProvider locale="en" onError={() => {}}>
        <DeleteDemoDataBlock />
      </IntlProvider>
    </Provider>,
  );

const dispatched = (type) => testStore.dispatched(type);
const kept = () => demoDataKeptSelector(testStore.store.getState(), 'demo_project');

const setPack = (pack) =>
  act(() => {
    testStore.store.dispatch(
      setDemoDataStatusAction({
        projectKey: 'demo_project',
        status: { pack, packs: [{ name: 'start' }, { name: 'hero' }] },
      }),
    );
  });

const deleteButton = (wrapper) => {
  wrapper.update();
  return wrapper.find('button[data-automation-id="deleteDemoDataButton"]');
};

const openDialog = () => {
  setPack('start');
  deleteButton(render()).simulate('click');
  return dispatched(SHOW_MODAL)[0].payload.activeModal.component;
};

const confirm = async () => {
  const dialog = openDialog();
  await act(async () => {
    dialog.props.onConfirm();
  });
};

const notification = () => dispatched(SHOW_NOTIFICATION)[0].payload;

describe('DeleteDemoDataBlock', () => {
  beforeEach(() => {
    testStore = createDemoDataTestStore();
    fetch.mockReset();
    mockTrackEvent.mockReset();
  });

  test('is disabled while the project has no demo data, or while its state is not known', () => {
    const wrapper = render();

    expect(deleteButton(wrapper).prop('disabled')).toBe(true);

    setPack(null);
    expect(deleteButton(wrapper).prop('disabled')).toBe(true);

    setPack('start');
    expect(deleteButton(wrapper).prop('disabled')).toBe(false);
  });

  test('deletes the full demo for every role that sees the tab', () => {
    const wrapper = render();

    // an older server still says who may write the full demo; the button does not look at it
    act(() => {
      testStore.store.dispatch(
        setDemoDataStatusAction({
          projectKey: 'demo_project',
          status: { pack: 'hero', packs: [{ name: 'hero', allowed: false }] },
        }),
      );
    });

    expect(deleteButton(wrapper).prop('disabled')).toBe(false);
  });

  test('sends no GA4 event 76 when the dialog opens', () => {
    openDialog();

    expect(mockTrackEvent).not.toHaveBeenCalled();
  });

  test('sends GA4 event 76 once, on the click of Delete in the dialog', async () => {
    fetch.mockResolvedValue(fullResult);
    const dialog = mount(
      <Provider store={testStore.store}>
        <IntlProvider locale="en" onError={() => {}}>
          {openDialog()}
        </IntlProvider>
      </Provider>,
    );

    await act(async () => {
      dialog.find('button[data-automation-id="submitButton"]').simulate('click');
    });

    expect(mockTrackEvent).toHaveBeenCalledTimes(1);
    expect(mockTrackEvent).toHaveBeenCalledWith(
      PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_DELETE_DATA_IN_DEMO_DATA_TAB,
    );
    expect(PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_DELETE_DATA_IN_DEMO_DATA_TAB).toEqual({
      action: 'click',
      category: 'project_settings',
      place: 'demo_data',
      element_name: 'button_delete_demo_data',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('sends no GA4 event 76 on Cancel', () => {
    const dialog = mount(
      <Provider store={testStore.store}>
        <IntlProvider locale="en" onError={() => {}}>
          {openDialog()}
        </IntlProvider>
      </Provider>,
    );

    dialog.find('button[data-automation-id="cancelButton"]').simulate('click');

    expect(mockTrackEvent).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('the dialog says that Auto Pattern-Analysis stays on', () => {
    expect(openDialog().props.description).toContain(
      'Auto Pattern-Analysis stays turned on in the project.',
    );
  });

  test('asks for confirmation before anything is deleted', () => {
    const dialog = openDialog();

    expect(dialog.type).toBe(DeleteConfirmationModal);
    expect(dialog.props.title).toBe('Delete Demo Data');
    expect(fetch).not.toHaveBeenCalled();
  });

  test('sends DELETE for the project on confirm', async () => {
    fetch.mockResolvedValue(fullResult);

    await confirm();

    expect(fetch).toHaveBeenCalledWith('../api/v1/demo/demo_project', { method: 'DELETE' });
  });

  test('tells what was deleted', async () => {
    fetch.mockResolvedValue(fullResult);
    await confirm();

    expect(notification().type).toBe(NOTIFICATION_TYPES.SUCCESS);
    expect(notification().message).toBe(
      'Demo data has been deleted: 5 launches, 1 dashboard, 1 filter, 1 pattern rule, 4 folders,' +
        ' 25 test cases, 1 milestone, 1 test plan, 3 runs',
    );
    expect(kept()).toEqual([]);
  });

  test('stores the kept objects with their reasons for the project, and says some were kept', async () => {
    const keptObjects = ["filter 'Demo filter': used by a widget outside the pack"];
    fetch.mockResolvedValue({ ...fullResult, filters: 0, kept: keptObjects });

    await confirm();

    expect(kept()).toEqual(keptObjects);
    expect(notification().message).toContain('Some objects were kept');
    expect(notification().message).not.toContain('filter');
  });

  test('says there was nothing to delete', async () => {
    fetch.mockResolvedValue(emptyResult);

    await confirm();

    expect(notification().type).toBe(NOTIFICATION_TYPES.INFO);
    expect(notification().message).toBe('There is no demo data to delete');
  });

  test('shows the server error as the default error notification', async () => {
    fetch.mockRejectedValue({ message: 'Forbidden' });

    await confirm();

    expect(dispatched(SHOW_DEFAULT_ERROR_NOTIFICATION)[0].payload.error).toBe('Forbidden');
    expect(dispatched(SHOW_NOTIFICATION)).toHaveLength(0);
    expect(demoDataOperationSelector(testStore.store.getState(), 'demo_project')).toBeNull();
  });
});
