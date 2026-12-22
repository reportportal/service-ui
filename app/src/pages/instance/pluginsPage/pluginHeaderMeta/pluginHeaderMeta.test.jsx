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
import { BTS_GROUP_TYPE, ANALYZER_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import { PLUGIN_TIERS, PLUGIN_TRUST_TIERS } from 'common/constants/pluginTiers';
import { PluginMetaRow } from './pluginMetaRow';
import { PluginBadge, BADGE_TONES } from '../pluginBadge';
import { PluginTierMarks } from './pluginTierMarks';

const mountIntl = (node) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      {node}
    </IntlProvider>,
  );
const find = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`).hostNodes();

// 02 · Plugin Detail, every frame: the line under the plugin's name
describe('PluginMetaRow', () => {
  test('a plugin on offer names its category and its latest version', () => {
    const wrapper = mountIntl(<PluginMetaRow groupType={BTS_GROUP_TYPE} version="5.7.0" />);

    expect(find(wrapper, 'pluginMetaCategory').text()).toBe('Category: Bug Tracking Systems');
    expect(find(wrapper, 'pluginMetaVersion').text()).toBe('Latest version: 5.7.0');
  });

  test('an installed plugin names the version running here', () => {
    const wrapper = mountIntl(
      <PluginMetaRow groupType={BTS_GROUP_TYPE} version="5.7.0" installed />,
    );

    expect(find(wrapper, 'pluginMetaVersion').text()).toBe('Current version: 5.7.0');
  });

  // a raw id like ANALYZER would be a label nobody wrote
  test('a group with no label of its own is left out', () => {
    const wrapper = mountIntl(<PluginMetaRow groupType={ANALYZER_GROUP_TYPE} version="1.0.0" />);

    expect(find(wrapper, 'pluginMetaCategory')).toHaveLength(0);
    expect(find(wrapper, 'pluginMetaRow').text()).toBe('Latest version: 1.0.0');
  });

  test('the caller may add a segment after the version', () => {
    const wrapper = mountIntl(
      <PluginMetaRow version="1.0.0">
        <span data-automation-id="extra">More</span>
      </PluginMetaRow>,
    );

    expect(find(wrapper, 'pluginMetaRow').text()).toBe('Latest version: 1.0.0More');
  });

  // each segment carries its separator on its left edge, inside a row the clipping box pulls left
  // by one separator, so a segment that wraps does not open its line with one
  test('every segment sits in the inner row, under the clipping box', () => {
    const wrapper = mountIntl(
      <PluginMetaRow groupType={BTS_GROUP_TYPE} version="5.7.0" installed />,
    );
    const row = find(wrapper, 'pluginMetaRow');
    const segments = row.children().first();

    expect(row.hasClass('meta-row')).toBe(true);
    expect(segments.hasClass('segments')).toBe(true);
    expect(segments.children().map((segment) => segment.hasClass('segment'))).toEqual([true, true]);
  });

  test('with nothing to say it renders nothing', () => {
    expect(find(mountIntl(<PluginMetaRow />), 'pluginMetaRow')).toHaveLength(0);
  });
});

describe('PluginTierMarks', () => {
  test('a premium official plugin gets the seal and the pill', () => {
    const wrapper = mountIntl(
      <PluginTierMarks trust={PLUGIN_TRUST_TIERS.OFFICIAL} tier={PLUGIN_TIERS.PREMIUM} />,
    );

    expect(find(wrapper, 'pluginTrustMark')).toHaveLength(1);
    expect(find(wrapper, 'pluginBadge').text()).toBe('Premium');
  });

  // Available. Premium Locked (26918:4366), Installed. Premium (27706:18118): the same dark,
  // mixed-case pill the catalogue row carries, not the pink uppercase one
  test("the pill is the catalogue row's", () => {
    const wrapper = mountIntl(<PluginTierMarks tier={PLUGIN_TIERS.PREMIUM} />);

    expect(wrapper.find(PluginBadge).prop('tone')).toBe(BADGE_TONES.PREMIUM_LABEL);
    expect(find(wrapper, 'pluginBadge').hasClass('premium-label')).toBe(true);
  });

  test('free is the ordinary case and gets no pill', () => {
    const wrapper = mountIntl(<PluginTierMarks tier={PLUGIN_TIERS.FREE} />);

    expect(find(wrapper, 'pluginBadge')).toHaveLength(0);
    expect(find(wrapper, 'pluginTrustMark')).toHaveLength(0);
  });
});
