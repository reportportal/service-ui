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


import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { fetch } from 'common/utils';
import { NOTIFICATION_TYPES } from 'controllers/notification';
import { WidgetsGrid } from './widgetsGrid';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
// the widget modules pull in chart libraries jest cannot load; neither renders with no widgets
jest.mock('./widget', () => ({ Widget: () => null }));
jest.mock('./emptyWidgetGrid', () => ({ EmptyWidgetGrid: () => null }));

const deleteWidgetFailingWith = async (error) => {
  fetch.mockReturnValue(Promise.reject(error));
  const showNotification = jest.fn();
  const wrapper = mount(
    <IntlProvider locale="en" onError={() => {}}>
      <WidgetsGrid
        projectKey="project"
        dashboard={{ id: 1, widgets: [] }}
        showNotification={showNotification}
        updateDashboardWidgetsAction={() => {}}
      />
    </IntlProvider>,
  );
  const grid = wrapper.find('WidgetsGrid').last().instance();

  grid.onDeleteWidget(7);
  await new Promise((resolve) => setTimeout(resolve));

  return showNotification.mock.calls[0][0];
};

describe('WidgetsGrid widget delete', () => {
  test("shows the server's message when the error has one", async () => {
    expect(await deleteWidgetFailingWith({ message: 'Dashboard is locked' })).toEqual({
      type: NOTIFICATION_TYPES.ERROR,
      message: 'Dashboard is locked',
    });
  });

  test('shows the generic message for an HTML or text error body', async () => {
    expect(await deleteWidgetFailingWith('<html>502 Bad Gateway</html>')).toEqual({
      type: NOTIFICATION_TYPES.ERROR,
      messageId: 'errorOccurredTryAgain',
    });
  });
});
