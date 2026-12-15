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
import { ALL_GROUP_TYPE, BTS_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import { PluginsFilter } from './pluginsFilter';

jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: () => {} }) }));

const render = (props = {}) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <PluginsFilter
        filterItems={[BTS_GROUP_TYPE]}
        activeItem={ALL_GROUP_TYPE}
        onFilterChange={() => {}}
        {...props}
      />
    </IntlProvider>,
  );

describe('PluginsFilter', () => {
  // EPMRPP-124280 #2: "Categories:" and the chips on one line
  test('labels the chips "Categories:" in the same row as the chips', () => {
    const wrapper = render();
    const row = wrapper.find('.plugins-filter').hostNodes();

    expect(row.childAt(0).text()).toBe('Categories:');
    expect(row.find('.plugins-filter-list').hostNodes()).toHaveLength(1);
  });

  test('a chip reports the category it stands for', () => {
    const onFilterChange = jest.fn();
    const wrapper = render({ onFilterChange });

    wrapper.find(`button#${BTS_GROUP_TYPE}`).simulate('click');

    expect(onFilterChange).toHaveBeenCalledWith(BTS_GROUP_TYPE);
  });
});
