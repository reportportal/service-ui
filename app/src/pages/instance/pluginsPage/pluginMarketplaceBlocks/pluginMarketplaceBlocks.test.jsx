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
import detail from 'controllers/plugins/__fixtures__/plugin-detail.json';
import removedDetail from 'controllers/plugins/__fixtures__/plugin-detail-removed.json';
import offlineDetail from 'controllers/plugins/__fixtures__/plugin-detail-offline.json';
import { PLUGIN_TRUST_TIERS } from 'common/constants/pluginTiers';
import { PluginMarketplaceBlocks, BLOCK_SECTIONS } from './pluginMarketplaceBlocks';

// the same answer with one part of it taken out, rather than a shape of this test's own making
const without = (...keys) =>
  Object.fromEntries(Object.entries(detail).filter(([key]) => !keys.includes(key)));

const render = (props = {}) =>
  mount(
    <IntlProvider locale="en">
      <PluginMarketplaceBlocks detail={detail} {...props} />
    </IntlProvider>,
  );

const find = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`);

describe('PluginMarketplaceBlocks', () => {
  // Plugin Detail. Installed. Premium — an installed plugin's page is this component under a
  // header that knows nothing of the marketplace, so the tier is stated here or nowhere.
  describe('the tier of the plugin the page is about', () => {
    const tierRow = (wrapper) => find(wrapper, 'pluginDetailTierRow');

    test('a premium plugin says so on an installed plugin’s page', () => {
      const wrapper = render();

      expect(detail.plugin.access).toBe('premium');
      expect(tierRow(wrapper).first().find('span.premium').first().text()).toMatch(/premium/i);
    });

    test('the trust axis is stated beside it, not instead of it', () => {
      const trustMark = find(tierRow(render()), 'pluginTrustMark').first();

      expect(trustMark.prop('data-trust')).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
    });

    // a public plugin costs nothing to say nothing about: the design gives it no pill
    test('nothing is claimed about a public plugin’s price', () => {
      const plugin = { ...detail.plugin, access: 'public' };
      const row = tierRow(render({ detail: { ...detail, plugin } }));

      expect(row.find('span.premium')).toHaveLength(0);
      expect(find(row, 'pluginTrustMark')).not.toHaveLength(0);
    });

    test('a plugin the registry said neither thing about has no tier row at all', () => {
      expect(tierRow(render({ detail: offlineDetail }))).toHaveLength(0);
    });

    // the page that carries the tier in its own header turns this off rather than doubling it
    test('the row can be left to the page above it', () => {
      expect(tierRow(render({ showTier: false }))).toHaveLength(0);
    });
  });

  // Available. Public (26918:4365): Versions, then Screenshots
  describe('the order of the blocks', () => {
    const ids = (wrapper) =>
      wrapper
        .find('[data-automation-id]')
        .hostNodes()
        .map((node) => node.prop('data-automation-id'));

    test('the versions come before the screenshots', () => {
      const order = ids(render());

      expect(order.indexOf('pluginVersions')).toBeGreaterThan(-1);
      expect(order.indexOf('pluginVersions')).toBeLessThan(order.indexOf('pluginScreenshots'));
    });

    // Installed. Integrations Empty (26918:4368): alerts above the integrations, versions below
    test('the alerts part has the alerts and no versions', () => {
      const wrapper = render({ section: BLOCK_SECTIONS.ALERTS });

      expect(find(wrapper, 'pluginAdvisoryAlert')).not.toHaveLength(0);
      expect(find(wrapper, 'pluginVersions')).toHaveLength(0);
      expect(find(wrapper, 'pluginScreenshots')).toHaveLength(0);
    });

    test('the versions part has the versions and no alerts', () => {
      const wrapper = render({ section: BLOCK_SECTIONS.VERSIONS });

      expect(find(wrapper, 'pluginVersions')).not.toHaveLength(0);
      expect(find(wrapper, 'pluginAdvisoryAlert')).toHaveLength(0);
      expect(find(wrapper, 'pluginDetailTierRow')).toHaveLength(0);
    });

    // an empty part has margins of its own, which opened a gap where nothing was shown
    test('an alerts part with nothing to say draws nothing at all', () => {
      const wrapper = render({
        detail: without('advisory', 'blocked', 'removed'),
        section: BLOCK_SECTIONS.ALERTS,
        showTier: false,
      });

      expect(find(wrapper, 'pluginMarketplaceBlocks')).toHaveLength(0);
    });

    test('an alerts part with one alert outside the column has no empty column under it', () => {
      const wrapper = render({
        detail: offlineDetail,
        offline: true,
        section: BLOCK_SECTIONS.ALERTS,
        showTier: false,
      });

      expect(find(wrapper, 'registryOfflineAlert').hostNodes()).toHaveLength(1);
      expect(wrapper.find('div.sections')).toHaveLength(0);
    });

    test('screenshots can be left out', () => {
      expect(find(render({ showScreenshots: false }), 'pluginScreenshots')).toHaveLength(0);
    });
  });

  describe('versions', () => {
    test('lists every published version, newest first', () => {
      const text = find(render(), 'pluginVersions').text();

      expect(find(render(), 'pluginVersionRow')).toHaveLength(3);
      // the design numbers the rows plainly; the old list prefixed them with "v."
      expect(text.indexOf('1.6.0')).toBeLessThan(text.indexOf('1.5.2'));
    });

    // the registry states a date, so it is shown as that date rather than shifted into the
    // reader's timezone
    test('a version row carries the publish date the registry stated', () => {
      expect(find(render(), 'pluginVersions').text()).toContain('Mar 12, 2026');
    });

    test('the versions block is absent when the registry named no versions', () => {
      const wrapper = render({ detail: { ...detail, versions: offlineDetail.versions } });

      expect(find(wrapper, 'pluginVersions')).toHaveLength(0);
    });
  });

  // FR-A-03. The endpoint has always taken an arbitrary version and the saga has always posted
  // whatever it was given; the list is where an admin reaches a version that is neither the
  // latest nor the one running.
  describe('rolling back to another version', () => {
    const installed = { installedVersion: '1.6.0', onUseVersion: () => {} };
    const rowFor = (wrapper, version) =>
      find(wrapper, 'pluginVersionRow').filterWhere(
        (node) => node.prop('data-version') === version,
      );

    test('posts the version whose row was clicked', () => {
      // 1.5.2 is blocked in the fixture, so an unblocked older version is added to roll back to
      const versions = [
        ...detail.versions,
        { version: '1.4.0', publishedAt: '2025-11-01T00:00:00Z', blocked: false },
      ];
      const posted = [];
      const wrapper = render({
        detail: { ...detail, versions },
        ...installed,
        onUseVersion: (version) => posted.push(version),
      });

      rowFor(wrapper, '1.4.0')
        .find('[data-automation-id="useVersionAction"]')
        .first()
        .prop('onClick')();

      expect(posted).toEqual(['1.4.0']);
    });

    test('the running version is labelled, not offered', () => {
      const wrapper = render(installed);
      const row = rowFor(wrapper, '1.6.0');

      expect(find(row, 'installedVersionMarker')).toHaveLength(1);
      expect(find(row, 'useVersionAction')).toHaveLength(0);
    });

    test('a blocked version is marked, not offered', () => {
      // FR-OP-03 keeps it in the history and refuses the download; a control here earns a 403
      const wrapper = render(installed);
      const row = rowFor(wrapper, '1.5.2');

      expect(detail.versions.find((v) => v.version === '1.5.2').blocked).toBe(true);
      // a red mark beside the version, carrying the operator's reason, rather than a word where
      // the action would be: the row still says whatever it otherwise would
      expect(find(row, 'blockedVersionMark')).not.toHaveLength(0);
      expect(find(row, 'useVersionAction')).toHaveLength(0);
    });

    test('a removed plugin offers no version at all', () => {
      // the registry answers 410 for every version, so none of them is reachable
      const wrapper = render({
        detail: { ...detail, removed: removedDetail.removed },
        ...installed,
      });

      expect(find(wrapper, 'useVersionAction')).toHaveLength(0);
    });

    test('a page with nothing installed shows no version actions', () => {
      // the available-plugin page renders this same component: there is nothing to change from
      const wrapper = render();

      expect(find(wrapper, 'useVersionAction')).toHaveLength(0);
      expect(find(wrapper, 'installedVersionMarker')).toHaveLength(0);
    });
  });

  // BA D9: no "What's new in X" card; the changelog is read on its row of the versions table
  describe('changelog', () => {
    test('there is no separate changelog card', () => {
      const wrapper = render();

      expect(find(wrapper, 'pluginChangelog')).toHaveLength(0);
      expect(wrapper.text()).not.toContain("What's new");
    });

    test('the notes are in the versions table, on the version they belong to', () => {
      const wrapper = render({ installedVersion: '1.5.2' });
      const row = wrapper.find(
        `[data-automation-id="pluginVersionRow"][data-version="${detail.changelog.version}"]`,
      );

      expect(find(row, 'releaseNotesBody').hostNodes().text()).toContain(detail.changelog.lines[0]);
    });
  });

  describe('screenshots', () => {
    test('renders one tile per screenshot', () => {
      expect(find(render(), 'pluginScreenshot')).toHaveLength(2);
    });

    // Plugin Detail. Available. No Screenshots (27364:15219). This used to hide the block, on the
    // reasoning that an empty group is absence of data — but the two absences are different, and
    // the frame separates them. The registry answering with none is a fact about the plugin, and
    // the block says it. A block that is simply gone reads as one still loading.
    test('the block stays and says so when the plugin published none', () => {
      const wrapper = render({ detail: { ...detail, screenshots: [] } });

      expect(find(wrapper, 'pluginScreenshots')).not.toHaveLength(0);
      expect(find(wrapper, 'pluginNoScreenshots').first().text()).toBe(
        'No screenshots for this plugin.',
      );
      expect(find(wrapper, 'pluginScreenshot')).toHaveLength(0);
    });

    // the other absence: nothing was asked and nothing answered, so an empty state would be a
    // claim this page cannot make
    test('the block is absent entirely when the registry was not believed', () => {
      const wrapper = render({ detail: offlineDetail, offline: true });

      expect(find(wrapper, 'pluginScreenshots')).toHaveLength(0);
      expect(find(wrapper, 'pluginNoScreenshots')).toHaveLength(0);
    });
  });

  // Plugin Detail. State. Loading (27399:15410). The design system has no skeleton pattern and the
  // frame forbids adding one, so an unresolved fetch is an empty column — and the caption is the
  // only thing separating it from a plugin that genuinely has nothing on it.
  describe('while the fetch is unresolved', () => {
    test('the loader names what is being waited for', () => {
      const wrapper = render({ loading: true });

      expect(find(wrapper, 'pluginDetailLoader').first().text()).toContain('Loading plugin');
      expect(find(wrapper, 'pluginDetailLoader').first().prop('role')).toBe('status');
    });
  });

  // BA D4: red for blocked, removed and a high or critical advisory; yellow for a low or medium
  // advisory and for a version this release does not support. Blocked, removed, then advisory.
  describe('alert colours and order', () => {
    const tone = (wrapper, id) => find(wrapper, id).hostNodes().prop('data-tone');
    const loud = { ...detail, removed: removedDetail.removed };
    const order = (wrapper) =>
      wrapper
        .find('[data-tone]')
        .hostNodes()
        .map((node) => node.prop('data-automation-id'))
        .filter((id) => /^plugin.*Alert$/.test(id));

    test('a blocked version and a removed plugin are errors', () => {
      const wrapper = render({ detail: loud });

      expect(tone(wrapper, 'pluginBlockedAlert')).toBe('error');
      expect(tone(wrapper, 'pluginRemovedAlert')).toBe('error');
    });

    test.each([
      ['critical', 'error'],
      ['high', 'error'],
      ['medium', 'warning'],
      ['low', 'warning'],
    ])('a %s advisory is drawn as %s', (severity, expected) => {
      const wrapper = render({ detail: { ...detail, advisory: { ...detail.advisory, severity } } });

      expect(tone(wrapper, 'pluginAdvisoryAlert')).toBe(expected);
    });

    test('blocked comes first, then removed, then the advisory, then the warning', () => {
      const wrapper = render({
        detail: loud,
        installedVersion: '1.5.2',
        productVersion: '26.1',
        installedCompatibility: { compatible: false, requires: '<26.0' },
      });

      expect(order(wrapper)).toEqual([
        'pluginBlockedAlert',
        'pluginRemovedAlert',
        'pluginAdvisoryAlert',
        'pluginInstalledIncompatibleAlert',
      ]);
      expect(tone(wrapper, 'pluginInstalledIncompatibleAlert')).toBe('warning');
    });
  });

  describe('marketplace alerts', () => {
    // State. Advisory (27032:9186): "Security risk" for high or critical, "Security advisory"
    // for low or medium, and no severity word in the header
    test.each([
      ['critical', 'Security risk'],
      ['high', 'Security risk'],
      ['medium', 'Security advisory'],
      ['low', 'Security advisory'],
    ])('a %s advisory is headed "%s"', (severity, header) => {
      const wrapper = render({ detail: { ...detail, advisory: { ...detail.advisory, severity } } });

      expect(find(wrapper, 'pluginAdvisoryAlert').hostNodes().text()).toBe(
        `${header}Leaks the API key into the log. Reported Mar 12, 2026.`,
      );
    });

    // the report date is its own sentence, so text without an end of its own gets a period
    test.each([
      ['Leaks the API key into the log', 'Leaks the API key into the log. Reported'],
      ['Leaks the API key into the log.', 'Leaks the API key into the log. Reported'],
      ['Leaks the API key!', 'Leaks the API key! Reported'],
      ['Leaks the API key?', 'Leaks the API key? Reported'],
    ])('the advisory text "%s" reads "%s"', (text, expected) => {
      const wrapper = render({ detail: { ...detail, advisory: { ...detail.advisory, text } } });

      expect(find(wrapper, 'pluginAdvisoryAlert').hostNodes().text()).toContain(expected);
    });

    test('without a report date the advisory text is left as sent', () => {
      const wrapper = render({
        detail: { ...detail, advisory: { ...detail.advisory, attachedAt: null } },
      });

      expect(find(wrapper, 'pluginAdvisoryAlert').hostNodes().text()).toMatch(
        /Leaks the API key into the log$/,
      );
    });

    // the frame's "Fixed in {version}" is not on the wire, and the keeps-running line is not drawn
    test('the advisory body is the text and when it was reported, nothing more', () => {
      const text = find(render(), 'pluginAdvisoryAlert').text();

      expect(text).not.toContain('keeps running');
      expect(text).not.toContain('Fixed in');
    });

    // State. Version Blocked (27032:9205), as drawn
    test('a blocked version says it keeps running but cannot be downgraded to', () => {
      const text = find(render(), 'pluginBlockedAlert').text();

      expect(text).toContain('Signed with a revoked key');
      expect(text).toContain(
        'The plugin keeps running, but this version cannot be reinstalled or downgraded to. Only a .jar you already have would let you return to it.',
      );
    });

    test.each([['Signed with a revoked key'], ['Signed with a revoked key.']])(
      'the blocked reason "%s" ends with one period',
      (reason) => {
        const wrapper = render({ detail: { ...detail, blocked: { ...detail.blocked, reason } } });
        const text = find(wrapper, 'pluginBlockedAlert').hostNodes().text();

        expect(text).toContain('Signed with a revoked key. The plugin keeps running');
        expect(text).not.toContain('..');
      },
    );

    // a ru short date ends with a period of its own ("12 мар. 2026 г."); the sentence after it
    // must still end with one
    describe('a locale whose dates end with a period', () => {
      const renderIn = (locale, props) =>
        mount(
          <IntlProvider locale={locale} onError={() => {}}>
            <PluginMarketplaceBlocks detail={detail} {...props} />
          </IntlProvider>,
        );

      test('the advisory report date ends with one period', () => {
        const text = find(renderIn('ru'), 'pluginAdvisoryAlert').hostNodes().text();

        expect(text).toMatch(/Reported 12 мар\. 2026 г\.$/);
      });

      test('the removal date ends its sentence with one period', () => {
        const removed = {
          ...removedDetail,
          removed: { ...removedDetail.removed, removalReason: '' },
        };
        const text = find(renderIn('ru', { detail: removed }), 'pluginRemovedAlert')
          .hostNodes()
          .text();

        expect(text).toMatch(/г\. The plugin keeps running/);
        expect(text).not.toMatch(/г\.\./);
      });
    });

    test('a removed plugin keeps running and leaves manual upload as the only path', () => {
      const text = find(render({ detail: removedDetail }), 'pluginRemovedAlert').text();

      expect(text).toContain('Vendor withdrew it');
      expect(text).toContain('Jan 5, 2026');
      // State. Plugin Removed (27032:9224), as drawn
      expect(text).toContain('Removed from the marketplace on Jan 5, 2026 following');
      expect(text).toContain(
        'The plugin keeps running, but no version can be installed, upgraded or downgraded.',
      );
      expect(text).toContain('From here on, only a .jar you already have can reinstall it.');
    });

    // State. Plugin Removed (27032:9224): "following {reason}" only when there is a reason
    test.each([[''], [null], ['   ']])(
      'a removed plugin with no reason (%p) is not told "following ."',
      (removalReason) => {
        const text = find(
          render({
            detail: { ...removedDetail, removed: { ...removedDetail.removed, removalReason } },
          }),
          'pluginRemovedAlert',
        ).text();

        expect(text).not.toContain('following');
        expect(text).toContain(
          'Removed from the marketplace on Jan 5, 2026. The plugin keeps running,',
        );
      },
    );

    // a missing or unparseable date drops the "on {date}" clause instead of reading "on ."
    test.each([[undefined], [null], ['not a date']])(
      'a removed plugin with no date (%p) is not told "on ."',
      (removedAt) => {
        const withReason = find(
          render({
            detail: { ...removedDetail, removed: { ...removedDetail.removed, removed: removedAt } },
          }),
          'pluginRemovedAlert',
        ).text();
        const noReason = find(
          render({
            detail: {
              ...removedDetail,
              removed: { ...removedDetail.removed, removed: removedAt, removalReason: '' },
            },
          }),
          'pluginRemovedAlert',
        ).text();

        expect(withReason).not.toContain(' on ');
        expect(withReason).toContain(
          'Removed from the marketplace following Vendor withdrew it. The plugin keeps running,',
        );
        expect(noReason).not.toContain(' on ');
        expect(noReason).toContain('Removed from the marketplace. The plugin keeps running,');
      },
    );

    test('a reason that ends its own sentence does not get a second full stop', () => {
      const text = find(
        render({
          detail: {
            ...removedDetail,
            removed: { ...removedDetail.removed, removalReason: 'a trademark claim.' },
          },
        }),
        'pluginRemovedAlert',
      ).text();

      expect(text).toContain(
        'on Jan 5, 2026 following a trademark claim. The plugin keeps running',
      );
    });

    // State. Plugin Removed (27032:9224): the one version known here, with no action
    test('a removed plugin still lists the version running here', () => {
      const wrapper = render({
        detail: removedDetail,
        installedVersion: '1.5.2',
        onUseVersion: () => {},
      });
      const versions = find(wrapper, 'pluginVersions').hostNodes();

      expect(find(wrapper, 'pluginVersionRow').hostNodes()).toHaveLength(1);
      expect(versions.text()).toContain(
        'The marketplace no longer returns versions for this plugin. Only the version running on this instance is known.',
      );
      expect(find(wrapper, 'installedVersionMarker').hostNodes()).toHaveLength(1);
      expect(find(wrapper, 'useVersionAction')).toHaveLength(0);
    });

    // State. Registry Offline (27358:14115)
    test('offline, an installed plugin is told about itself and still lists its version', () => {
      const wrapper = render({ detail: offlineDetail, offline: true, installedVersion: '5.7.0' });

      expect(find(wrapper, 'registryOfflineAlert').hostNodes().text()).toBe(
        "Can't connect to the plugin marketplace" +
          'The plugin keeps running on 5.7.0. Until the connection returns, nothing can be upgraded,' +
          ' downgraded or reinstalled from the marketplace — a .jar you already have can still be' +
          ' uploaded manually. No marketplace warnings can be checked either, so none showing is not' +
          ' an all-clear.',
      );
      expect(find(wrapper, 'pluginVersionRow').hostNodes()).toHaveLength(1);
      expect(find(wrapper, 'pluginVersions').hostNodes().text()).toContain(
        "Can't reach the marketplace, so the version list is unavailable. The plugin keeps running on the version below.",
      );
    });

    test('offline, a page with nothing installed keeps the catalogue wording and no table', () => {
      const wrapper = render({ detail: offlineDetail, offline: true });

      expect(find(wrapper, 'registryOfflineAlert').hostNodes().text()).toMatch(
        /could not be reached/,
      );
      expect(find(wrapper, 'pluginVersionRow')).toHaveLength(0);
    });

    test('no alert is rendered when the registry reports nothing against the plugin', () => {
      const wrapper = render({ detail: without('advisory', 'blocked') });

      expect(find(wrapper, 'pluginAdvisoryAlert')).toHaveLength(0);
      expect(find(wrapper, 'pluginBlockedAlert')).toHaveLength(0);
      expect(find(wrapper, 'pluginRemovedAlert')).toHaveLength(0);
    });

    // a field this service never sends can only ever render a blank clause, so it is not read
    // at all: reading it would put a sentence on screen that nothing can fill
    test('no alert reads a field the registry does not publish', () => {
      const wrapper = render({
        detail: {
          ...detail,
          advisory: { ...detail.advisory, fixedIn: '9.9.9' },
          blocked: { blockedAt: detail.blocked.blockedAt, blockReason: 'never sent' },
          removed: { removedAt: '2026-01-05T12:00:00Z', removalReason: 'Vendor withdrew it' },
        },
      });

      // BA B1: no "Fixed in"
      expect(find(wrapper, 'pluginAdvisoryAlert').text()).not.toContain('9.9.9');
      expect(find(wrapper, 'pluginAdvisoryAlert').text()).not.toMatch(/fixed in/i);
      expect(find(wrapper, 'pluginBlockedAlert').text()).not.toContain('never sent');
      expect(find(wrapper, 'pluginRemovedAlert').text()).not.toContain('Jan 5, 2026');
    });
  });

  describe('the installed version is out of range', () => {
    const capped = {
      compatible: false,
      requires: '>=25.1, <26.0',
      ceiling: '<26.0',
      ceilingReason: 'Breaks the launch view on 26.0',
    };
    const alert = (props) =>
      find(
        render({ installedVersion: '1.5.2', productVersion: '26.1', ...props }),
        'pluginInstalledIncompatibleAlert',
      );

    test('the alert states the version, the range, this release and the operator’s note', () => {
      const text = alert({ installedCompatibility: capped }).text();

      expect(text).toContain("This version doesn't support this ReportPortal release");
      expect(text).toContain('Version 1.5.2 supports ReportPortal >=25.1, <26.0');
      expect(text).toContain('this instance runs 26.1');
      expect(text).toContain('Marketplace note: Breaks the launch view on 26.0');
    });

    // BA D6: a warning, and the plugin keeps running
    test('says the plugin keeps running', () => {
      expect(alert({ installedCompatibility: capped }).text()).toContain(
        'The plugin keeps running',
      );
    });

    // service-api names the bound that failed; nothing here parses the range to find it
    test.each([
      ['lower', 'Version 1.5.2 needs a newer ReportPortal release (>=25.1, <26.0)'],
      ['upper', "Version 1.5.2 doesn't support ReportPortal 26.1 yet (>=25.1, <26.0)"],
      ['ceiling', 'The marketplace operator capped version 1.5.2 below ReportPortal 26.1 (<26.0)'],
    ])('a failed %s bound is named', (failedBound, sentence) => {
      const text = alert({ installedCompatibility: { ...capped, failedBound } }).text();

      expect(text).toContain(sentence);
      expect(text).toContain('The plugin keeps running');
    });

    test('without a failed bound the range is quoted as sent', () => {
      expect(alert({ installedCompatibility: capped }).text()).toContain(
        'Version 1.5.2 supports ReportPortal >=25.1, <26.0; this instance runs 26.1.',
      );
    });

    test('without a ceiling reason there is no note', () => {
      const text = alert({
        installedCompatibility: { compatible: false, requires: '<26.0' },
      }).text();

      expect(text).toContain('Version 1.5.2 supports');
      expect(text).not.toContain('Marketplace note');
    });

    test.each([
      ['compatible', { compatible: true, requires: '>=25.1' }],
      ['unknown', {}],
      ['absent', null],
    ])('is hidden when the verdict is %s', (_, installedCompatibility) => {
      expect(alert({ installedCompatibility })).toHaveLength(0);
    });

    test.each([
      ['offline', { offline: true }],
      ['failed', { failed: true }],
      ['unmatched', { unmatched: true }],
    ])('is hidden when the marketplace is %s', (_, state) => {
      expect(alert({ installedCompatibility: capped, ...state })).toHaveLength(0);
    });
  });

  describe('degradation', () => {
    const loud = { ...detail, removed: removedDetail.removed };

    const assertNothingClaimed = (wrapper) => {
      expect(find(wrapper, 'pluginDetailTierRow')).toHaveLength(0);
      expect(find(wrapper, 'pluginVersions')).toHaveLength(0);
      expect(find(wrapper, 'pluginChangelog')).toHaveLength(0);
      expect(find(wrapper, 'pluginScreenshots')).toHaveLength(0);
      expect(find(wrapper, 'pluginAdvisoryAlert')).toHaveLength(0);
      expect(find(wrapper, 'pluginBlockedAlert')).toHaveLength(0);
      expect(find(wrapper, 'pluginRemovedAlert')).toHaveLength(0);
    };

    test('offline shows nothing registry-derived, whatever the payload carried', () => {
      const wrapper = render({ detail: loud, offline: true, registryHost: 'registry.rp.io' });

      assertNothingClaimed(wrapper);
    });

    // the address is not named: ADR-004 lets an enterprise point the instance at its own registry,
    // so a literal host is least useful to the customers most likely to see this
    test('offline says so without naming the address', () => {
      const wrapper = render({
        detail: loud,
        offline: true,
        registryHost: offlineDetail.registry.host,
      });
      const alert = find(wrapper, 'registryOfflineAlert').text();

      expect(alert).toMatch(/could not be reached/i);
      expect(alert).not.toContain('marketplace.reportportal.io');
    });

    // the same rule as the catalogue: a failure is not a quieter kind of offline
    test('a failed request shows nothing registry-derived either', () => {
      const wrapper = render({ detail: loud, failed: true });

      assertNothingClaimed(wrapper);
    });

    test('a failed request says so rather than looking like a plugin with nothing to report', () => {
      const wrapper = render({ detail: loud, failed: true });

      expect(find(wrapper, 'catalogueUnavailableAlert')).toHaveLength(1);
    });

    // an unmatched plugin was never asked about, so whatever the store still holds is some
    // other plugin's answer
    test('an unmatched plugin claims nothing and says what it is instead', () => {
      const wrapper = render({ detail: loud, unmatched: true });

      assertNothingClaimed(wrapper);
      // described for what it is — hand-installed — rather than for what the registry lacks
      expect(find(wrapper, 'pluginUnmatchedAlert').text()).toMatch(/installed from a \.jar/i);
    });

    test('an unmatched plugin whose registry is down is explained as offline, once', () => {
      const wrapper = render({ detail: loud, unmatched: true, offline: true });

      expect(find(wrapper, 'registryOfflineAlert')).toHaveLength(1);
      expect(find(wrapper, 'pluginUnmatchedAlert')).toHaveLength(0);
    });

    test('nothing is claimed while the request is still in flight', () => {
      const wrapper = render({ detail: loud, loading: true });

      assertNothingClaimed(wrapper);
      expect(find(wrapper, 'pluginDetailLoader')).toHaveLength(1);
    });
  });
});
