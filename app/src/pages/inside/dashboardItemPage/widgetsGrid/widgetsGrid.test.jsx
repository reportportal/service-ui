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
import { WidgetsGrid } from './widgetsGrid';

const mockGridMounts = jest.fn();

jest.mock('react-grid-layout', () => {
  // eslint-disable-next-line global-require
  const { Component: MockComponent } = require('react');
  class Responsive extends MockComponent {
    componentDidMount() {
      mockGridMounts();
    }

    render() {
      return <div>{this.props.children}</div>;
    }
  }
  return { Responsive, WidthProvider: (component) => component };
});

jest.mock('./widget', () => ({ Widget: () => null }));

const dashboard = {
  id: 1,
  widgets: [
    {
      widgetId: 10,
      widgetType: 'launchStatistics',
      widgetPosition: { positionX: 0, positionY: 0 },
      widgetSize: { width: 6, height: 4 },
    },
  ],
};

describe('WidgetsGrid', () => {
  const renderGrid = (updateDashboardWidgetsAction) =>
    mount(
      <WidgetsGrid
        projectKey="project"
        dashboard={dashboard}
        showNotification={() => {}}
        updateDashboardWidgetsAction={updateDashboardWidgetsAction}
      />,
      { wrappingComponent: IntlProvider, wrappingComponentProps: { locale: 'en' } },
    );
  const dragWidget = (wrapper) => {
    const oldPosition = { i: '10', x: 0, y: 0, w: 6, h: 4 };
    const newPosition = { ...oldPosition, x: 6 };
    act(() => {
      wrapper.find('Responsive').prop('onDragStop')([newPosition], oldPosition, newPosition);
    });
  };

  beforeEach(() => {
    mockGridMounts.mockClear();
  });

  test('lays out the stored layout again when saving a moved widget fails', () => {
    const updateDashboardWidgetsAction = jest.fn();
    const wrapper = renderGrid(updateDashboardWidgetsAction);
    expect(mockGridMounts).toHaveBeenCalledTimes(1);

    dragWidget(wrapper);
    const [savedDashboard, { onFailure }] = updateDashboardWidgetsAction.mock.calls[0];
    expect(savedDashboard.widgets[0].widgetPosition).toEqual({ positionX: 6, positionY: 0 });

    act(() => {
      onFailure();
    });
    wrapper.update();

    expect(mockGridMounts).toHaveBeenCalledTimes(2);
  });

  test('keeps the same grid when a moved widget is saved', () => {
    const updateDashboardWidgetsAction = jest.fn();
    const wrapper = renderGrid(updateDashboardWidgetsAction);

    dragWidget(wrapper);
    const [savedDashboard] = updateDashboardWidgetsAction.mock.calls[0];
    wrapper.setProps({ dashboard: savedDashboard });
    wrapper.update();

    expect(mockGridMounts).toHaveBeenCalledTimes(1);
  });
});
