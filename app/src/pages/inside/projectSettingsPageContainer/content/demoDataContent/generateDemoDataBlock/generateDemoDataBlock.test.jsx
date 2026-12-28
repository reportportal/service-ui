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
import {
  NOTIFICATION_TYPES,
  SHOW_DEFAULT_ERROR_NOTIFICATION,
  SHOW_NOTIFICATION,
} from 'controllers/notification/constants';
import { demoDataOperationSelector } from 'controllers/demoData';
import { GenerateDemoDataBlock } from './generateDemoDataBlock';
import { createDemoDataTestStore } from '../testStore';

let testStore;

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));

const dispatched = (type) => testStore.dispatched(type);

const generate = async (props = {}) => {
  const wrapper = mount(
    <Provider store={testStore.store}>
      <IntlProvider locale="en" onError={() => {}}>
        <GenerateDemoDataBlock {...props} />
      </IntlProvider>
    </Provider>,
  );
  await act(async () => {
    wrapper.find('button').first().simulate('click');
  });
};

describe('GenerateDemoDataBlock', () => {
  beforeEach(() => {
    testStore = createDemoDataTestStore();
    fetch.mockReset();
  });

  test('shows only the server message for a 409, without the default error wording', async () => {
    const message = 'Demo data is already in the project. Delete it to generate it again.';
    fetch.mockRejectedValue({ errorCode: 4091, message, status: 409 });
    const onSuccess = jest.fn();

    await generate({ onSuccess });

    const [toast] = dispatched(SHOW_NOTIFICATION);
    expect(toast.payload.type).toBe(NOTIFICATION_TYPES.ERROR);
    expect(toast.payload.message).toBe(message);
    expect(dispatched(SHOW_DEFAULT_ERROR_NOTIFICATION)).toHaveLength(0);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  test('keeps the default error notification for other errors', async () => {
    fetch.mockRejectedValue({ errorCode: 5000, message: 'Unclassified error', status: 500 });

    await generate();

    expect(dispatched(SHOW_DEFAULT_ERROR_NOTIFICATION)[0].payload.error).toBe('Unclassified error');
    expect(dispatched(SHOW_NOTIFICATION)).toHaveLength(0);
  });

  test('reports success when the data is generated, then that Auto Pattern-Analysis is on', async () => {
    fetch.mockResolvedValue({ launchIds: [1], dashboardId: 2 });
    const onSuccess = jest.fn();

    await generate({ onSuccess });

    expect(fetch).toHaveBeenCalledWith('../api/v1/demo/demo_project/generate', {
      method: 'POST',
      data: {},
    });
    expect(onSuccess).toHaveBeenCalled();
    expect(dispatched(SHOW_NOTIFICATION).map((action) => action.payload.message)).toEqual([
      'Demo data has been successfully generated',
      'Auto Pattern-Analysis has been turned on in the project',
    ]);
  });

  test('ends the request in the store also when it fails', async () => {
    fetch.mockRejectedValue({ message: 'Unclassified error', status: 500 });

    await generate();

    expect(demoDataOperationSelector(testStore.store.getState(), 'demo_project')).toBeNull();
  });
});
