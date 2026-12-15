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
import { Button } from '@reportportal/ui-kit';
import { IntlProvider } from 'react-intl';
import catalogue from 'controllers/plugins/__fixtures__/catalogue.json';
import { PLUGIN_TIERS, PLUGIN_TRUST_TIERS } from 'common/constants/pluginTiers';
import { PluginBadge } from '../../pluginBadge';
import { VersionMark } from '../../versionMark';
import { toAvailableRow, toInstalledRow } from '../../pluginsCatalog/utils';
import { PluginsItem } from './pluginsItem';

const availableEntry = (id) => catalogue.available.find((entry) => entry.id === id);
const slack = availableEntry('plugin-notify-slack');
const azure = availableEntry('plugin-bts-azure');
const jira = catalogue.installed.find((row) => row.name === 'jira');
// the installed plugin whose update is being withheld: 5.0.0 is published and needs 26.2
const sauce = catalogue.installed.find((row) => row.name === 'sauce-labs');
// the available plugin whose latest build does not run on this release
const incompatibleAvailable = availableEntry('plugin-other-sauce-labs');
// GET /plugin's half of the same plugin: the local record the merged entry is joined onto
const localJira = {
  name: jira.name,
  enabled: jira.enabled,
  groupType: jira.groupType,
  details: { name: 'Jira', version: jira.version },
};

const localSauce = {
  name: sauce.name,
  enabled: sauce.enabled,
  groupType: sauce.groupType,
  details: { name: 'Sauce Labs', version: sauce.version },
};

const render = (data, props = {}) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <PluginsItem data={data} productVersion={catalogue.instance.productVersion} {...props} />
    </IntlProvider>,
  );

const find = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`);
const trustOf = (wrapper) => find(wrapper, 'pluginTrustMark').first().prop('data-trust');

describe('PluginsItem', () => {
  describe('the trust axis', () => {
    test('a partner plugin says so beside its name', () => {
      const row = toAvailableRow({ ...slack, tier: PLUGIN_TRUST_TIERS.PARTNER });

      expect(trustOf(render(row))).toBe(PLUGIN_TRUST_TIERS.PARTNER);
    });

    // the bug this fixes: the row read one field for both axes, so the pricier of the two won
    test('a premium partner plugin carries both marks, not one of them', () => {
      const wrapper = render(toAvailableRow({ ...azure, tier: PLUGIN_TRUST_TIERS.PARTNER }));

      expect(trustOf(wrapper)).toBe(PLUGIN_TRUST_TIERS.PARTNER);
      expect(wrapper.find(`span[data-badge="${PLUGIN_TIERS.PREMIUM}"]`)).toHaveLength(1);
    });

    test('an installed plugin is no longer left with no tier at all', () => {
      expect(trustOf(render(toInstalledRow(localJira, jira)))).toBe(
        PLUGIN_TRUST_TIERS.OFFICIAL,
      );
    });

    // the same rule as every other marketplace signal: unverifiable is unsaid
    test('a row whose registry block cannot be believed vouches for nobody', () => {
      const wrapper = render(toInstalledRow(localJira, jira, false));

      expect(find(wrapper, 'pluginTrustMark')).toHaveLength(0);
    });
  });

  describe('a build that does not run on this release', () => {
    // the explanation is the tooltip's content now, not the browser's `title`
    const markOf = (wrapper) =>
      find(wrapper, 'pluginIncompatibleMark').first().parents(VersionMark).first();
    const reasonOf = (wrapper) => markOf(wrapper).prop('tooltipContent');
    const actionButton = (wrapper) => find(wrapper, 'pluginRowAction').find('button').first();

    test('an available row is marked and its Install is dead', () => {
      const wrapper = render(toAvailableRow(incompatibleAvailable));

      expect(find(wrapper, 'pluginIncompatibleMark')).not.toHaveLength(0);
      expect(actionButton(wrapper).prop('disabled')).toBe(true);
    });

    test('the mark names the requirement and the release this instance runs', () => {
      const reason = reasonOf(render(toAvailableRow(incompatibleAvailable)));

      expect(reason).toContain('>=26.2');
      expect(reason).toContain('26.1');
    });

    test('a row whose latest build does run is neither marked nor disabled', () => {
      const wrapper = render(toAvailableRow(slack));

      expect(find(wrapper, 'pluginIncompatibleMark')).toHaveLength(0);
      expect(actionButton(wrapper).prop('disabled')).toBe(false);
    });

    // NON_NULL means service-api sends nothing when it could not decide, and reading that as a
    // refusal would ground every plugin on an instance that never set rp.product.version
    test('a verdict that never arrived is not a refusal', () => {
      const wrapper = render(toAvailableRow({ ...slack, compatible: undefined, requires: undefined }));

      expect(find(wrapper, 'pluginIncompatibleMark')).toHaveLength(0);
      expect(actionButton(wrapper).prop('disabled')).toBe(false);
    });

    // the state that was invisible: updateAvailable is absent whether the instance is current or
    // the newer build cannot be taken, so without the mark the second one read as the first
    test('an installed row says an update is being withheld rather than nothing', () => {
      const wrapper = render(toInstalledRow(localSauce, sauce));
      const reason = reasonOf(wrapper);

      expect(reason).toContain('5.0.0');
      expect(reason).toContain('>=26.2');
      expect(reason).toContain('26.1');
      expect(find(wrapper, 'pluginRowAction')).toHaveLength(0);
    });

    describe('an older update is offered while the newest is withheld', () => {
      const withheld =
        'Version 5.0.0 is available but needs ReportPortal >=26.2. This instance runs 26.1.';
      const withUpdate = (updateAvailable) =>
        toInstalledRow(localSauce, {
          ...sauce,
          marketplace: { ...sauce.marketplace, updateAvailable },
        });

      test('the tooltip names the older version as the newest that runs here', () => {
        const wrapper = render(withUpdate({ version: '4.5.0' }));

        expect(reasonOf(wrapper)).toBe(`${withheld} Version 4.5.0 is the newest that runs here.`);
        expect(find(wrapper, 'pluginRowAction')).toHaveLength(1);
      });

      test('without one the tooltip says only what is withheld', () => {
        expect(reasonOf(render(toInstalledRow(localSauce, sauce)))).toBe(withheld);
      });
    });

    describe('the version running here is out of range', () => {
      const zephyr = catalogue.installed.find((row) => row.name === 'zephyr');
      const local = {
        name: zephyr.name,
        enabled: zephyr.enabled,
        groupType: zephyr.groupType,
        details: { name: 'Zephyr', version: zephyr.version },
      };
      const withVerdict = (installedCompatibility) =>
        toInstalledRow(local, {
          ...zephyr,
          marketplace: { ...zephyr.marketplace, installedCompatibility },
        });

      test('the tooltip names the running version, the range, this release and the operator’s note', () => {
        const reason = reasonOf(render(toInstalledRow(local, zephyr)));

        expect(reason).toBe(
          'Version 3.1.0 supports ReportPortal >=25.1, <26.0. This instance runs 26.1.'
            + ' Marketplace note: Breaks the launch view on 26.0',
        );
      });

      test('without a note the tooltip has none', () => {
        const reason = reasonOf(
          render(withVerdict({ compatible: false, requires: '>=25.1, <26.0' })),
        );

        expect(reason).not.toContain('Marketplace note');
        expect(reason).toContain('Version 3.1.0 supports');
      });

      test('without this instance’s release it says only that it is unsupported', () => {
        const reason = reasonOf(
          render(toInstalledRow(local, zephyr), { productVersion: undefined }),
        );

        expect(reason).toBe(
          "Version 3.1.0 doesn't support the ReportPortal release this instance runs."
            + ' Marketplace note: Breaks the launch view on 26.0',
        );
      });

      test('an undecided verdict puts no mark on the row', () => {
        expect(find(render(withVerdict({})), 'pluginIncompatibleMark')).toHaveLength(0);
        expect(find(render(withVerdict(null)), 'pluginIncompatibleMark')).toHaveLength(0);
      });
    });

    test('an installed row that is genuinely current is not marked', () => {
      const rally = catalogue.installed.find((row) => row.name === 'rally');
      const wrapper = render(
        toInstalledRow(
          { name: rally.name, enabled: rally.enabled, groupType: rally.groupType,
            details: { name: 'Rally', version: rally.version } },
          rally,
        ),
      );

      expect(find(wrapper, 'pluginIncompatibleMark')).toHaveLength(0);
    });

    // the same rule as every other marketplace signal: unverifiable is unsaid
    test('a row whose registry block cannot be believed claims no incompatibility', () => {
      const wrapper = render(toInstalledRow(localSauce, sauce, false));

      expect(find(wrapper, 'pluginIncompatibleMark')).toHaveLength(0);
    });
  });

  describe('the one badge a row shows', () => {
    // the tier badge shares the automation id, so this asks for the marketplace ones specifically
    const MARKETPLACE_BADGES = ['REMOVED', 'BLOCKED', 'ADVISORY'];
    const badges = (wrapper) =>
      wrapper
        .find('span[data-automation-id="pluginBadge"]')
        .map((b) => b.prop('data-badge'))
        .filter((badge) => MARKETPLACE_BADGES.includes(badge));
    // tone is a PluginBadge prop, so read it off the component rather than the span it renders
    const advisoryBadge = (wrapper) =>
      wrapper.find(PluginBadge).filterWhere((b) => b.prop('data-badge') === 'ADVISORY').first();
    // the same local half, with whatever registry block a case needs
    const installed = (marketplace) =>
      toInstalledRow(localJira, { ...jira, marketplace: { ...jira.marketplace, ...marketplace } });

    // the checked-in fixture has a row that is both, and it used to print a pill for each: three
    // pills on one row make the reader rank them, and the ranking is not theirs to do
    test('a row that is several bad things at once shows only the worst', () => {
      const wrapper = render(installed({}));

      expect(badges(wrapper)).toEqual(['BLOCKED']);
    });

    test('removal outranks a block', () => {
      const wrapper = render(
        installed({ removed: { removed: '2026-03-01T00:00:00Z', removalReason: 'withdrawn' } }),
      );

      expect(badges(wrapper)).toEqual(['REMOVED']);
    });

    test('a block outranks an advisory', () => {
      expect(badges(render(installed({ blocked: null })))).toEqual(['ADVISORY']);
    });

    test('a row with nothing wrong shows no badge at all', () => {
      expect(badges(render(installed({ advisory: null, blocked: null })))).toEqual([]);
    });

    // EPMRPP-124280: as the design draws it, the marketplace signal is one outlined red
    // "Security risk" tag in the action column, whatever the cause; the cause is on hover
    test('every marketplace signal is the same Security risk tag', () => {
      const mild = render(installed({ blocked: null, advisory: { severity: 'low', text: 'x' } }));
      const blocked = render(installed({}));

      expect(advisoryBadge(mild).prop('tone')).toBe('status-danger');
      expect(advisoryBadge(mild).text()).toContain('Security risk');
      const block = blocked.find(PluginBadge).filterWhere((b) => b.prop('data-badge') === 'BLOCKED');
      expect(block.first().prop('tone')).toBe('status-danger');
      expect(block.first().text()).toContain('Security risk');
    });

    test('the tag sits with the action, not under the name', () => {
      const wrapper = render(installed({ blocked: null, advisory: { severity: 'high', text: 'x' } }));
      const actionColumn = wrapper.find('.plugins-additional-block').first();

      expect(actionColumn.find('span[data-badge="ADVISORY"]')).toHaveLength(1);
    });

    // a list is where an admin decides which plugin to open first, so the severity the registry
    // published is still said, on hover and to automation
    test('the tag names the severity the registry published', () => {
      const wrapper = render(
        installed({ blocked: null, advisory: { severity: 'high', text: 'x' } }),
      );

      expect(advisoryBadge(wrapper).prop('title')).toMatch(/^Advisory — high\. /);
      expect(advisoryBadge(wrapper).prop('data-severity')).toBe('high');
    });

    test('an advisory with no severity is still a tag, just an unqualified one', () => {
      const wrapper = render(installed({ blocked: null, advisory: { text: 'x' } }));

      expect(advisoryBadge(wrapper).prop('title')).toMatch(/^Advisory\. /);
      expect(advisoryBadge(wrapper).prop('data-severity')).toBeNull();
    });
  });

  /**
   * Catalog. Row — Installed · not configured. Installed and switched on, but nothing has been set
   * up, so the plugin cannot actually run. Without this the row looks ready and the admin finds out
   * only when whatever they expected to happen does not.
   */
  describe('a plugin with nothing configured', () => {
    const rowWith = (overrides) => ({ ...toInstalledRow(localJira, jira), ...overrides });
    const state = (wrapper) => find(wrapper, 'pluginRowState').first();

    test('says so where the action would be', () => {
      const wrapper = render(rowWith({ configured: false }));

      expect(state(wrapper).text()).toContain('Not configured');
      expect(state(wrapper).prop('tone')).toBe('status');
    });

    test('and says what to do about it', () => {
      expect(state(render(rowWith({ configured: false }))).prop('title')).toBe(
        'Configure or add an integration to start using this plugin.',
      );
    });

    test('a configured plugin says nothing of the sort', () => {
      expect(find(render(rowWith({ configured: true })), 'pluginRowState')).toHaveLength(0);
    });

    /**
     * Switched off outranks unconfigured: a plugin that is off will not run either way, and
     * sending an admin to configure something they deliberately disabled is the wrong direction.
     */
    test('switched off outranks unconfigured', () => {
      const wrapper = render(rowWith({ configured: false, enabled: false }));

      expect(state(wrapper).text()).toBe('Disabled');
    });

    // not knowing is not the same as knowing there is none
    test('an unknown answer makes no claim', () => {
      expect(find(render(rowWith({ configured: undefined })), 'pluginRowState')).toHaveLength(0);
    });
  });

  /**
   * The operator's own reason for a block or an advisory is unbounded and belongs on the plugin
   * page; a list tooltip that can be any length is a list that jumps about. What the row carries
   * instead is a fixed shape: when it happened, and where to go for the rest.
   */
  describe('what a marketplace badge says on hover', () => {
    const hintOf = (wrapper, badge) =>
      wrapper.find(`span[data-badge="${badge}"]`).first().prop('title');

    test('a blocked row gives the date and points at the plugin page', () => {
      const hint = hintOf(render(toInstalledRow(localJira, jira)), 'BLOCKED');

      expect(hint).toContain('Mar 12, 2026');
      expect(hint).toContain('Open the plugin page');
      // and not the operator's own words, which have no length limit
      expect(hint).not.toContain('revoked key');
    });

    test('an advisory row gives the date it was attached', () => {
      const unblocked = {
        ...jira,
        marketplace: { ...jira.marketplace, blocked: null },
      };
      const hint = hintOf(render(toInstalledRow(localJira, unblocked)), 'ADVISORY');

      expect(hint).toContain('Mar 12, 2026');
      expect(hint).toContain('Open the plugin page');
    });

    test('a date nobody recorded leaves the rest of the sentence standing', () => {
      const undated = {
        ...jira,
        marketplace: { ...jira.marketplace, blocked: { version: '1.5.2' } },
      };
      const hint = hintOf(render(toInstalledRow(localJira, undated)), 'BLOCKED');

      expect(hint).toMatch(/blocked by the marketplace/i);
      expect(hint).toContain('Open the plugin page');
    });
  });

  // the two axes are drawn as two things, so neither count may be read off the other
  test('the trust mark is not one of the badges beside it', () => {
    const wrapper = render(toAvailableRow(azure));

    expect(wrapper.find('span[data-badge="premium"]')).toHaveLength(1);
    expect(find(wrapper, 'pluginTrustMark')).not.toHaveLength(0);
  });

  /**
   * There is no Free badge. No design row carries one, and the catalogue SPEC names only the
   * Premium badge — a badge on almost every row tells a reader nothing, and spends the reader's
   * attention on the ordinary case.
   */
  test('a free plugin carries no tier badge at all', () => {
    const wrapper = render(toAvailableRow(slack));

    expect(wrapper.find('span[data-badge="free"]')).toHaveLength(0);
    expect(wrapper.find('span[data-badge="premium"]')).toHaveLength(0);
  });

  // the access axis is not a property of where the row sits: a paid plugin is paid once installed
  test('an installed premium plugin says it is premium, as an available one does', () => {
    const wrapper = render(toInstalledRow(localJira, jira));

    expect(wrapper.find('span[data-badge="premium"]')).toHaveLength(1);
  });

  /**
   * EPMRPP-124280: the row as the catalogue frames draw it (Figma 26984:10772, 26984:11283).
   */
  describe('the row as the design draws it', () => {
    const titleLine = (wrapper) => wrapper.find('.plugins-info-content').first();
    const action = (wrapper) => wrapper.find('[data-automation-id="pluginRowAction"]').first();

    test('Upgrade Version is a borderless action with an icon', () => {
      const wrapper = render(toInstalledRow(localJira, jira));
      const button = action(wrapper).find(Button).first();

      expect(action(wrapper).prop('data-action')).toBe('UPDATE');
      expect(button.prop('variant')).toBe('text');
      expect(button.prop('icon')).toBeTruthy();
      expect(button.text()).toContain('Upgrade Version');
    });

    test('Discover Premium is the outlined action', () => {
      const wrapper = render(toAvailableRow({ ...azure, locked: true }));
      const button = action(wrapper).find(Button).first();

      expect(action(wrapper).prop('data-action')).toBe('DISCOVER_PREMIUM');
      expect(button.prop('variant')).toBe('ghost');
    });

    test('Premium sits in the title line, beside the name', () => {
      const wrapper = render(toAvailableRow(azure));
      const premium = titleLine(wrapper).find(PluginBadge).filterWhere(
        (b) => b.prop('data-badge') === PLUGIN_TIERS.PREMIUM,
      );

      expect(premium).toHaveLength(1);
      expect(premium.prop('tone')).toBe('premium-label');
      expect(premium.text()).toBe('Premium');
    });

    test('Uploaded Manually sits in the title line as the quiet provenance label', () => {
      const wrapper = render(toInstalledRow({ ...localJira, pluginType: 'EXTENSION' }, undefined));
      const label = titleLine(wrapper).find(PluginBadge).filterWhere(
        (b) => b.prop('data-badge') === 'UPLOADED_MANUALLY',
      );

      expect(label.prop('tone')).toBe('provenance');
    });

    // the incompatibility mark sat beside the version, which the row no longer prints
    test('the incompatibility mark moves into the title line', () => {
      const wrapper = render(toInstalledRow(localSauce, sauce));

      expect(titleLine(wrapper).find(VersionMark)).toHaveLength(1);
    });

    test('Disabled is the outlined status tag', () => {
      const wrapper = render({ ...toInstalledRow(localJira, jira), enabled: false });
      const disabled = wrapper.find(PluginBadge).filterWhere(
        (b) => b.prop('data-automation-id') === 'pluginRowState',
      );

      expect(disabled.prop('tone')).toBe('status');
      expect(disabled.text()).toBe('Disabled');
    });
  });
});
