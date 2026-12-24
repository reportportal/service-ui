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
import { fetch } from 'common/utils';
import { DeleteConfirmationModal } from 'components/deleteConfirmationModal';
import { SHOW_MODAL } from 'controllers/modal';
import {
  NOTIFICATION_TYPES,
  SHOW_DEFAULT_ERROR_NOTIFICATION,
  SHOW_NOTIFICATION,
} from 'controllers/notification/constants';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';

const mockDispatch = jest.fn();

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: () => 'demo_project',
}));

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

const render = (props = {}) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <DeleteDemoDataBlock {...props} />
    </IntlProvider>,
  );

const dispatched = (type) =>
  mockDispatch.mock.calls.map(([action]) => action).filter((action) => action.type === type);

const openDialog = (props) => {
  render(props).find('button[data-automation-id="deleteDemoDataButton"]').simulate('click');
  return dispatched(SHOW_MODAL)[0].payload.activeModal.component;
};

const confirm = async (props) => {
  const dialog = openDialog(props);
  await act(async () => {
    dialog.props.onConfirm();
  });
};

const notification = () => dispatched(SHOW_NOTIFICATION)[0].payload;

describe('DeleteDemoDataBlock', () => {
  beforeEach(() => {
    mockDispatch.mockReset();
    fetch.mockReset();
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
    const onDelete = jest.fn();

    await confirm({ onDelete });

    expect(notification().type).toBe(NOTIFICATION_TYPES.SUCCESS);
    expect(notification().message).toBe(
      'Demo data has been deleted: 5 launches, 1 dashboard, 1 filter, 1 pattern rule, 4 folders,' +
        ' 25 test cases, 1 milestone, 1 test plan, 3 runs',
    );
    expect(onDelete).toHaveBeenCalledWith([]);
  });

  test('passes the kept objects with their reasons on, and says some were kept', async () => {
    const kept = ["filter 'Demo filter': used by a widget outside the pack"];
    fetch.mockResolvedValue({ ...fullResult, filters: 0, kept });
    const onDelete = jest.fn();

    await confirm({ onDelete });

    expect(onDelete).toHaveBeenCalledWith(kept);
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
  });
});
