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
import { Provider } from 'react-redux';
import { legacy_createStore as createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { ComponentHealthCheckTable } from './componentHealthCheckTable';

jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: function MockLink({ children, className }) {
    return <span className={className}>{children}</span>;
  },
}));

jest.mock('controllers/pages', () => {
  const slugs = { organizationSlug: 'org', projectSlug: 'proj' };
  return {
    ...jest.requireActual('controllers/pages'),
    urlOrganizationAndProjectSelector: () => slugs,
  };
});

const getWidget = (state = 'ready') => ({
  contentParameters: {
    widgetOptions: {
      attributeKeys: ['platform'],
      minPassingRate: 80,
      latest: false,
      excludeSkipped: false,
      state,
    },
  },
  content: {},
  appliedFilters: [{ id: 1 }],
});

const mountWidget = (widget) =>
  mount(
    <Provider store={createStore(() => ({}))}>
      <IntlProvider locale="en" onError={() => {}}>
        <ComponentHealthCheckTable widget={widget} />
      </IntlProvider>
    </Provider>,
  );

describe('ComponentHealthCheckTable', () => {
  test('shows the new empty state when there is no data', () => {
    const wrapper = mountWidget(getWidget());

    expect(wrapper.find('WidgetStateMessage')).toHaveLength(1);
    expect(wrapper.text()).toContain('No data to display');
    expect(wrapper.text()).toContain('No launches match the widget filter yet.');
    expect(wrapper.text()).not.toContain('No data available.');
  });

  test('shows the new loader while the widget is loading', () => {
    const wrapper = mountWidget(getWidget());
    const instance = wrapper
      .findWhere(
        (node) => node.instance() && node.instance().state && 'isLoading' in node.instance().state,
      )
      .first()
      .instance();

    act(() => {
      instance.setState({ isLoading: true });
    });
    wrapper.update();

    expect(wrapper.find('WidgetStateMessage').first().prop('isLoading')).toBe(true);
    expect(wrapper.find('SpinningPreloader')).toHaveLength(0);
    expect(wrapper.text()).not.toContain('No data to display');
  });

  test('keeps the materialized view message while the data is rendering', () => {
    const wrapper = mountWidget(getWidget('rendering'));

    expect(wrapper.find('NoDataAvailableMaterializedView')).toHaveLength(1);
    expect(wrapper.text()).toContain('Please wait, It could take up to several minutes.');
  });
});
