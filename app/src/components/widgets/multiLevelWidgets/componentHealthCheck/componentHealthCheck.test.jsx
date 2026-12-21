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
import {
  COLOR_CHART_HEALTH_BURGUNDY,
  COLOR_CHART_HEALTH_DULL_GREEN,
  COLOR_CHART_HEALTH_DULL_RED,
  COLOR_CHART_PASSED,
} from 'common/constants/colors';
import { DEFAULT_LAUNCHES_LIMIT, TEST_ITEMS_TYPE_LIST } from 'controllers/testItem';
import { TEST_ITEM_PAGE } from 'controllers/pages';
import { ComponentHealthCheck } from './componentHealthCheck';

jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: function MockLink({ children, className }) {
    return <span className={className}>{children}</span>;
  },
}));

const mockGetStatisticsLink = jest.fn(() => ({ query: {} }));
jest.mock('controllers/testItem', () => ({
  ...jest.requireActual('controllers/testItem'),
  statisticsLinkSelector: () => mockGetStatisticsLink,
}));

jest.mock('controllers/pages', () => {
  const slugs = { organizationSlug: 'org', projectSlug: 'proj' };
  return {
    ...jest.requireActual('controllers/pages'),
    urlOrganizationAndProjectSelector: () => slugs,
  };
});

const getWidget = (result, attributeKeys = ['platform', 'browser']) => ({
  contentParameters: {
    widgetOptions: { attributeKeys, minPassingRate: 80, latest: false, excludeSkipped: false },
  },
  content: { result },
  appliedFilters: [{ id: 1 }],
});

const groups = [
  { attributeValue: 'android', passingRate: 62, total: 48 },
  { attributeValue: 'linux', passingRate: 12, total: 17 },
  { attributeValue: 'macos', passingRate: 100, total: 41 },
  { attributeValue: 'firefox', passingRate: 85, total: 39 },
];

const widgetTree = (widget, props = {}) => (
  <IntlProvider locale="en" onError={() => {}}>
    <ComponentHealthCheck widget={widget} {...props} />
  </IntlProvider>
);

const mountWidget = (widget, props = {}) =>
  mount(<Provider store={createStore(() => ({}))}>{widgetTree(widget, props)}</Provider>);

const sectionTitles = (wrapper) => wrapper.find('h3.section-title').map((title) => title.text());

describe('ComponentHealthCheck', () => {
  test('splits groups into Failed and Passed sections by the min passing rate', () => {
    const wrapper = mountWidget(getWidget(groups));

    expect(sectionTitles(wrapper)).toEqual(['Failed (2 cases)', 'Passed (2 cases)']);
    expect(wrapper.find('h4.item-title').map((title) => title.text())).toEqual([
      'android',
      'linux',
      'macos',
      'firefox',
    ]);
  });

  test('shows the passing rate and the number of test cases of a group', () => {
    const wrapper = mountWidget(getWidget(groups));
    const values = wrapper
      .find('.group-item')
      .first()
      .find('span.stat-item-value')
      .map((value) => value.text());

    expect(values).toEqual(['62 %', '48']);
  });

  test('colors the line of each group by its passing rate', () => {
    const wrapper = mountWidget(getWidget(groups));
    const colors = wrapper
      .find('span.color-line')
      .map((line) => line.prop('style').backgroundColor);

    expect(colors).toEqual([
      COLOR_CHART_HEALTH_DULL_RED,
      COLOR_CHART_HEALTH_BURGUNDY,
      COLOR_CHART_PASSED,
      COLOR_CHART_HEALTH_DULL_GREEN,
    ]);
  });

  test('hides the Failed section when every group passes', () => {
    const wrapper = mountWidget(getWidget(groups.filter(({ passingRate }) => passingRate >= 80)));

    expect(sectionTitles(wrapper)).toEqual(['Passed (2 cases)']);
  });

  test('hides the Passed section when every group fails', () => {
    const wrapper = mountWidget(getWidget(groups.filter(({ passingRate }) => passingRate < 80)));

    expect(sectionTitles(wrapper)).toEqual(['Failed (2 cases)']);
  });

  test('shows the empty state and keeps the attribute keys when the level has no data', () => {
    const wrapper = mountWidget(getWidget([]));

    expect(wrapper.text()).toContain('No data to display');
    expect(wrapper.text()).toContain('No launches match the widget filter yet.');
    expect(wrapper.find('.breadcrumbs .item').map((item) => item.text())).toEqual([
      'platform',
      'browser',
    ]);
    expect(wrapper.find('.group-item')).toHaveLength(0);
    expect(wrapper.find('ScrollWrapper')).toHaveLength(0);
  });

  test('re-measures the scrollbar when the widget is resized', () => {
    const wrapper = mountWidget(getWidget(groups));

    expect(wrapper.find('ScrollWrapper').prop('updateOnResize')).toBe(true);
  });

  test('drills down to the next level on a group click', async () => {
    const fetchWidget = jest.fn(() => Promise.resolve());
    const wrapper = mountWidget(getWidget(groups), { fetchWidget });

    await act(async () => {
      wrapper.find('.group-item').first().simulate('click');
    });

    expect(fetchWidget).toHaveBeenCalledWith({ attributes: ['android'] });
  });

  test('goes back to the clicked level on a breadcrumb click', async () => {
    const fetchWidget = jest.fn(() => Promise.resolve());
    const wrapper = mountWidget(getWidget(groups), { fetchWidget });

    await act(async () => {
      wrapper.find('.group-item').first().simulate('click');
    });
    wrapper.update();
    expect(wrapper.find('.breadcrumbs a.link').text()).toContain('android');

    await act(async () => {
      wrapper.find('.breadcrumbs a.link').simulate('click');
    });
    wrapper.update();

    expect(fetchWidget).toHaveBeenLastCalledWith({ attributes: [] });
    expect(wrapper.find('.breadcrumbs a.link')).toHaveLength(0);
    expect(wrapper.find('.group-item-clickable')).toHaveLength(groups.length);
  });

  test('links a group to its test items with the group attribute and the widget filter', () => {
    mockGetStatisticsLink.mockClear();
    const wrapper = mountWidget(getWidget(groups));

    expect(mockGetStatisticsLink).toHaveBeenCalledWith({
      statuses: ['PASSED', 'FAILED', 'SKIPPED', 'INTERRUPTED'],
      launchesLimit: DEFAULT_LAUNCHES_LIMIT,
      compositeAttribute: 'platform:android',
      launchOwner: undefined,
      launchOwnerFilter: false,
      isLatest: false,
    });
    expect(wrapper.find('MockLink').first().prop('to')).toEqual({
      query: {},
      payload: {
        organizationSlug: 'org',
        projectSlug: 'proj',
        filterId: 1,
        testItemIds: TEST_ITEMS_TYPE_LIST,
      },
      type: TEST_ITEM_PAGE,
    });
  });

  test('leaves skipped tests out of the test items link when the widget excludes them', () => {
    mockGetStatisticsLink.mockClear();
    const widget = getWidget(groups);
    widget.contentParameters.widgetOptions.excludeSkipped = true;
    mountWidget(widget);

    expect(mockGetStatisticsLink.mock.calls[0][0].statuses).toEqual([
      'PASSED',
      'FAILED',
      'INTERRUPTED',
    ]);
  });

  test('resets the drill-down when the widget settings change', async () => {
    const props = { fetchWidget: jest.fn(() => Promise.resolve()), clearQueryParams: jest.fn() };
    const wrapper = mountWidget(getWidget(groups), props);

    await act(async () => {
      wrapper.find('.group-item').first().simulate('click');
    });
    wrapper.update();
    expect(wrapper.find('.breadcrumbs a.link')).toHaveLength(1);
    expect(props.clearQueryParams).not.toHaveBeenCalled();

    act(() => {
      wrapper.setProps({ children: widgetTree(getWidget(groups, ['platform', 'version']), props) });
    });
    wrapper.update();

    expect(props.clearQueryParams).toHaveBeenCalledTimes(1);
    expect(wrapper.find('.breadcrumbs a.link')).toHaveLength(0);
    expect(wrapper.find('.breadcrumbs .item').map((item) => item.text())).toEqual([
      'platform',
      'version',
    ]);

    act(() => {
      wrapper.setProps({ children: widgetTree(getWidget(groups), props) });
    });
    wrapper.update();

    expect(props.clearQueryParams).toHaveBeenCalledTimes(2);
    expect(wrapper.find('.breadcrumbs a.link')).toHaveLength(0);
  });

  test('does not drill down when there is only one level', () => {
    const fetchWidget = jest.fn(() => Promise.resolve());
    const wrapper = mountWidget(getWidget(groups, ['platform']), { fetchWidget });

    wrapper.find('.group-item').first().simulate('click');

    expect(wrapper.find('.group-item-clickable')).toHaveLength(0);
    expect(fetchWidget).not.toHaveBeenCalled();
  });

  test('separates the levels in the breadcrumbs with a chevron', () => {
    const wrapper = mountWidget(getWidget(groups, ['platform', 'browser', 'version']));

    expect(wrapper.find('i.chevron')).toHaveLength(2);
  });
});
