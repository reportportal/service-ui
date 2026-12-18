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

import { shallow } from 'enzyme';
import createSagaMiddleware from 'redux-saga';
import { createStore, applyMiddleware } from 'redux';
import { attachmentSagas, fetchFirstAttachmentsAction } from 'controllers/log/attachments';
import { LogItemInfoTabs } from './logItemInfoTabs';

jest.mock('react-tracking', () => ({
  ...jest.requireActual('react-tracking'),
  __esModule: true,
  default: () => (Component) => Component,
}));

jest.mock('../../logsGridWrapper', () => ({ LogsGridWrapper: () => null }));

jest.mock('../infoTabs', () => ({ InfoTabs: () => null }));

const Tabs = LogItemInfoTabs.WrappedComponent;

function openAttachments() {
  const fetchFirstAttachments = jest.fn();
  const wrapper = shallow(
    <Tabs
      intl={{ formatMessage: ({ defaultMessage }) => defaultMessage }}
      loading={false}
      isDetailedLogView
      activeRetry={{ id: 1, path: '10.1' }}
      retryId={1}
      logId={1}
      logItem={{}}
      isSauceLabsIntegrationView={false}
      onToggleSauceLabsIntegrationView={jest.fn()}
      sauceLabsIntegrations={[]}
      tracking={{ trackEvent: jest.fn(), getTrackingData: jest.fn() }}
      activeTabId="attachments"
      fetchFirstAttachments={fetchFirstAttachments}
    />,
  );

  return { wrapper, fetchFirstAttachments };
}

test('reopening an empty Attachments tab requests the selected retry again', () => {
  const { wrapper, fetchFirstAttachments } = openAttachments();
  wrapper.setProps({ retryId: 2, activeRetry: { id: 2, path: '10.1.2' } });
  fetchFirstAttachments.mockClear();
  wrapper.prop('setActiveTab')('logs');
  wrapper.prop('setActiveTab')('attachments');
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(1);
});

test('refreshes visible attachments when navigating between retries of the same item', () => {
  const { wrapper, fetchFirstAttachments } = openAttachments();
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(1);
  wrapper.setProps({ retryId: 2, activeRetry: { id: 2, path: '10.1.2' } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(2);
  wrapper.setProps({ loading: true });
  wrapper.setProps({ activeTabId: 'logs', retryId: 3 });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(2);
});

test('refreshes ID-based views without waiting for a path', () => {
  const { wrapper, fetchFirstAttachments } = openAttachments();
  wrapper.setProps({ isDetailedLogView: false, logId: 2, retryId: 2, activeRetry: { id: 2 } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(2);
  wrapper.setProps({ activeRetry: { id: 2, path: '10.2' } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(2);
  wrapper.setProps({ retryId: 3, activeRetry: { id: 3 } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(3);
});

test('waits until a retry path is available before fetching attachments', () => {
  const { wrapper, fetchFirstAttachments } = openAttachments();
  wrapper.setProps({ retryId: 2, activeRetry: { id: 2 } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(1);
  wrapper.setProps({ activeRetry: { id: 2, path: '10.1.2' } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(2);
});

test('the attachment fetch action requests binary logs under the selected retry path', () => {
  const retry = { id: 2, path: '10.1.2' };
  const parent = { id: 1, path: '10.1', retries: [retry] };
  const state = {
    project: { info: { projectKey: 'example' } },
    testItem: { parentItems: [{ id: 10 }, parent] },
    log: { historyItems: [parent] },
    location: { payload: { testItemIds: '10/1' }, query: { logParams: 'retryId=2' } },
  };
  const saga = createSagaMiddleware();
  const dispatch = jest.fn();
  const store = createStore((current = state, action) => {
    dispatch(action);
    return current;
  }, applyMiddleware(saga));
  const task = saga.run(attachmentSagas);
  try {
    store.dispatch(fetchFirstAttachmentsAction());
    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          url: expect.stringContaining('filter.under.path=10.1.2'),
          options: expect.objectContaining({
            params: expect.objectContaining({ 'filter.ex.binaryContent': true }),
          }),
        }),
      }),
    );
  } finally {
    task.cancel();
  }
});
