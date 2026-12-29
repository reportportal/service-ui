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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import { act } from 'react';
import { mount } from 'enzyme';
import { Provider } from 'react-redux';
import { IntlProvider } from 'react-intl';
import { createStore } from 'redux';
import { fetch } from 'common/utils';
import { MOST_FAILED_TEST_CASES_TABLE } from 'common/constants/widgetTypes';
import { SimpleWidget } from './widget';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
const mockBaseEventParameters = {
  instanceId: 'instance',
  buildVersion: '1',
  userId: 1,
  isAutoAnalyzerEnabled: false,
  isPatternAnalyzerEnabled: false,
  projectInfoId: 1,
  isAdmin: false,
};
jest.mock('controllers/appInfo', () => ({
  ...jest.requireActual('controllers/appInfo'),
  baseEventParametersSelector: () => mockBaseEventParameters,
}));
jest.mock('components/widgets', () => ({
  CHARTS: {},
  MATERIALIZED_VIEW_WIDGETS: [],
  MULTI_LEVEL_WIDGETS_MAP: {},
  WIDGETS_WITH_INTERNAL_EMPTY_STATE: [],
}));
jest.mock('pages/inside/dashboardItemPage/modals/common/messages', () => ({
  widgetTypesMessages: {},
}));
jest.mock('components/main/analytics/events/common/widgetPages/utils', () => ({
  getEcWidget: () => ({}),
}));
jest.mock('../../modals/common/utils', () => ({ isWidgetDataAvailable: () => false }));
jest.mock('../../modals/editWidgetModal', () => ({ EditWidgetModal: () => null }));
jest.mock('../../modals/deleteWidgetModal', () => ({ DeleteWidgetModal: () => null }));
jest.mock('../../modals/updateWidgetDataModal', () => ({ UpdateWidgetDataModal: () => null }));
jest.mock('./widgetHeader', () => ({ WidgetHeader: () => null }));
jest.mock('./widgetStateMessage', () => ({ WidgetStateMessage: () => null }));
jest.mock('react-lazyload', () => () => null);

const UPDATE_INTERVAL = 60000;
const store = createStore(() => ({
  location: { payload: { dashboardId: 1 } },
  project: { info: { projectKey: 'project' } },
  user: { info: { id: 1, userId: 'user' } },
}));

describe('SimpleWidget auto update', () => {
  let wrapper;

  const setPageHidden = (isHidden) =>
    act(async () => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
      document.dispatchEvent(new Event('visibilitychange'));
    });
  const waitFor = (time) =>
    act(async () => {
      jest.advanceTimersByTime(time);
    });
  beforeEach(async () => {
    jest.useFakeTimers();
    fetch.mockReset();
    fetch.mockResolvedValue({ id: 1, widgetType: MOST_FAILED_TEST_CASES_TABLE, content: {} });
    wrapper = mount(
      <Provider store={store}>
        <IntlProvider locale="en" onError={() => {}}>
          <SimpleWidget
            widgetId={1}
            widgetType={MOST_FAILED_TEST_CASES_TABLE}
            observer={{ subscribe: () => {} }}
          />
        </IntlProvider>
      </Provider>,
    );
    await waitFor(0);
    fetch.mockClear();
  });

  afterEach(() => {
    delete document.hidden;
    jest.useRealTimers();
  });

  test('requests the data by the interval on a visible page', async () => {
    await waitFor(UPDATE_INTERVAL);

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('does not request the data in a hidden tab, updates once when the user returns', async () => {
    await setPageHidden(true);
    await waitFor(5 * UPDATE_INTERVAL);
    expect(fetch).not.toHaveBeenCalled();

    await setPageHidden(false);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('does not update when the user returns before the interval has passed', async () => {
    await setPageHidden(true);
    await waitFor(UPDATE_INTERVAL / 2);
    await setPageHidden(false);

    expect(fetch).not.toHaveBeenCalled();
  });

  test('does not update after the widget is unmounted', async () => {
    await setPageHidden(true);
    await waitFor(UPDATE_INTERVAL);
    wrapper.unmount();
    await setPageHidden(false);

    expect(fetch).not.toHaveBeenCalled();
  });
});
