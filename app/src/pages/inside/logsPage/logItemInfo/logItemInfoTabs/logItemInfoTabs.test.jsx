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
import { fetch } from 'common/utils/fetch';
import { fetchSagas } from 'controllers/fetch';
import {
  attachmentSagas,
  attachmentsReducer,
  clearAttachmentsAction,
  fetchAttachmentsConcatAction,
  fetchFirstAttachmentsAction,
} from 'controllers/log/attachments';
import { LogItemInfoTabs } from './logItemInfoTabs';

jest.mock('common/utils/fetch', () => ({ fetch: jest.fn() }));

jest.mock('react-tracking', () => ({
  ...jest.requireActual('react-tracking'),
  __esModule: true,
  default: () => (Component) => Component,
}));

jest.mock('../../logsGridWrapper', () => ({ LogsGridWrapper: () => null }));

jest.mock('../infoTabs', () => ({ InfoTabs: () => null }));

const Tabs = LogItemInfoTabs.WrappedComponent;

// item opens on its default tab (All logs for a passed item), then user clicks Attachments
function openAttachments() {
  const fetchFirstAttachments = jest.fn();
  let wrapper = null;
  const setActiveTabId = (activeTabId) => wrapper?.setProps({ activeTabId });
  wrapper = shallow(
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
      activeTabId="logs"
      setActiveTabId={setActiveTabId}
      fetchFirstAttachments={fetchFirstAttachments}
    />,
  );
  wrapper.prop('setActiveTab')('attachments');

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
  wrapper.setProps({ isDetailedLogView: false, retryId: 2, activeRetry: { id: 2 } });
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(2);
  wrapper.setProps({ activeRetry: { id: 2, path: '10.1.2' } });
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

function mountFailedItem(props) {
  const setActiveTabId = jest.fn();
  const setDefaultTabItemId = jest.fn();
  const fetchFirstAttachments = jest.fn();
  shallow(
    <Tabs
      intl={{ formatMessage: ({ defaultMessage }) => defaultMessage }}
      loading={false}
      isDetailedLogView
      activeRetry={{ id: 1, path: '10.1', status: 'FAILED' }}
      retryId={1}
      logId={1}
      logItem={{}}
      isSauceLabsIntegrationView={false}
      onToggleSauceLabsIntegrationView={jest.fn()}
      sauceLabsIntegrations={[]}
      tracking={{ trackEvent: jest.fn(), getTrackingData: jest.fn() }}
      activeTabId="attachments"
      failedItemTab="stack"
      setActiveTabId={setActiveTabId}
      setDefaultTabItemId={setDefaultTabItemId}
      fetchFirstAttachments={fetchFirstAttachments}
      {...props}
    />,
  );

  return { setActiveTabId, setDefaultTabItemId, fetchFirstAttachments };
}

test('opens a new failed item on the failed item tab', () => {
  const { setActiveTabId, setDefaultTabItemId, fetchFirstAttachments } = mountFailedItem({
    defaultTabItemId: 2,
  });
  expect(setActiveTabId).toHaveBeenCalledWith('stack');
  expect(setDefaultTabItemId).toHaveBeenCalledWith(1);
  expect(fetchFirstAttachments).not.toHaveBeenCalled();
});

test('keeps the open tab when the same item is mounted again', () => {
  const { setActiveTabId, setDefaultTabItemId, fetchFirstAttachments } = mountFailedItem({
    defaultTabItemId: 1,
  });
  expect(setActiveTabId).not.toHaveBeenCalled();
  expect(setDefaultTabItemId).not.toHaveBeenCalled();
  expect(fetchFirstAttachments).toHaveBeenCalledTimes(1);
});

test.each([
  ['first page', fetchFirstAttachmentsAction(), true],
  ['page while the tab is closed', fetchFirstAttachmentsAction(), false],
  ['next page', fetchAttachmentsConcatAction({ params: { 'page.page': 2 }, concat: true }), true],
])('ignores a late %s from the previous retry', async (_, previousRequest, tabOpen) => {
  const retries = [2, 3].map((id) => ({ id, path: `10.1.${id}` }));
  const parent = { id: 1, path: '10.1', retries };
  const state = {
    project: { info: { projectKey: 'example' } },
    testItem: { parentItems: [{ id: 10 }, parent] },
    log: { historyItems: [parent] },
    location: { payload: { testItemIds: '10/1' }, query: { logParams: 'retryId=2' } },
  };
  const saga = createSagaMiddleware();
  const store = createStore(
    (current = state, action) => ({
      ...current,
      location:
        action.type === 'switchRetry'
          ? { ...current.location, query: { logParams: 'retryId=3' } }
          : current.location,
      attachments: attachmentsReducer(current.attachments, action),
    }),
    applyMiddleware(saga),
  );
  const tasks = [saga.run(attachmentSagas), saga.run(fetchSagas)];
  const replies = [];
  fetch.mockImplementation(() => new Promise((resolve) => replies.push(resolve)));
  try {
    store.dispatch(previousRequest);
    store.dispatch({ type: 'switchRetry' });
    if (!tabOpen) {
      store.dispatch(clearAttachmentsAction());
      replies[0]({ content: ['stale'] });
      await Promise.resolve();
      expect(store.getState().attachments.logsWithAttachments).toEqual([]);
      expect(store.getState().attachments.loading).toBe(false);
      return;
    }
    store.dispatch(fetchFirstAttachmentsAction());
    expect(fetch).toHaveBeenLastCalledWith(
      expect.stringContaining('filter.under.path=10.1.3'),
      expect.objectContaining({
        params: expect.objectContaining({ 'filter.ex.binaryContent': true }),
      }),
    );
    store.dispatch(clearAttachmentsAction());
    expect(store.getState().attachments.loading).toBe(true);
    replies[1]({ content: ['selected'] });
    await Promise.resolve();
    expect(store.getState().attachments.logsWithAttachments).toEqual(['selected']);
    replies[0]({ content: ['stale'] });
    await Promise.resolve();
    expect(store.getState().attachments.logsWithAttachments).toEqual(['selected']);

    store.dispatch(fetchAttachmentsConcatAction({ params: { 'page.page': 2 }, concat: true }));
    replies[2]({ content: ['next'] });
    await Promise.resolve();
    expect(store.getState().attachments.logsWithAttachments).toEqual(['selected', 'next']);
  } finally {
    tasks.forEach((task) => task.cancel());
    fetch.mockReset();
  }
});
