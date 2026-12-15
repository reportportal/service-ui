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
import catalogue from 'controllers/plugins/__fixtures__/catalogue.json';
import { isSearchWithoutResults } from './catalogRows';
import { PluginsCatalog } from './pluginsCatalog';

// GET /plugin for the one installed plugin the catalogue fixture pairs with its verdict
const localJira = {
  name: 'jira',
  type: 'JIRA',
  enabled: true,
  groupType: BTS_GROUP_TYPE,
  details: { name: 'Jira', version: '1.5.2' },
};
const settled = {
  installedPlugins: [localJira],
  marketplaceInstalled: catalogue.installed,
  availablePlugins: [],
  activeCategory: ALL_GROUP_TYPE,
  query: 'nothing matches this',
};

// EPMRPP-124321: the page drops its Categories row only for this one state
describe('isSearchWithoutResults', () => {
  test('a settled query that matches nothing in either group', () => {
    expect(isSearchWithoutResults(settled)).toBe(true);
  });

  test('not when an installed plugin matches the query', () => {
    expect(isSearchWithoutResults({ ...settled, query: 'jira' })).toBe(false);
  });

  test('not when the server answered with available plugins', () => {
    expect(isSearchWithoutResults({ ...settled, availablePlugins: catalogue.available })).toBe(
      false,
    );
  });

  test('not for a chip alone, with no query', () => {
    expect(
      isSearchWithoutResults({
        ...settled,
        installedPlugins: [],
        activeCategory: BTS_GROUP_TYPE,
        query: '  ',
      }),
    ).toBe(false);
  });

  test('not while the answer is awaited, nor after a failure', () => {
    expect(isSearchWithoutResults({ ...settled, loading: true })).toBe(false);
    expect(isSearchWithoutResults({ ...settled, failed: true })).toBe(false);
  });

  // offline, the available half is not shown, so only the installed half can match
  test('offline, available entries in the store do not count as results', () => {
    expect(
      isSearchWithoutResults({ ...settled, offline: true, availablePlugins: catalogue.available }),
    ).toBe(true);
  });

  // the helper and the list must never disagree, or the chips vanish over a list with rows
  test('agrees with the zero state the list renders', () => {
    [settled, { ...settled, query: 'jira' }, { ...settled, query: 'jira', offline: true }].forEach(
      (props) => {
        const wrapper = mount(
          <IntlProvider locale="en" onError={() => {}}>
            <PluginsCatalog {...props} onRowAction={() => {}} />
          </IntlProvider>,
        );
        const zero = wrapper.find('[data-automation-id="noSearchResults"]').hostNodes();

        expect(zero.exists()).toBe(isSearchWithoutResults(props));
        // with no Categories row above it, the zero state takes the frame's own offset
        expect(zero.exists() && zero.hasClass('plugins-catalog-empty-search')).toBe(zero.exists());
      },
    );
  });
});
