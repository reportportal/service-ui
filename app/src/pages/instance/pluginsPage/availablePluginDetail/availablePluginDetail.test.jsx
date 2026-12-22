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
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import catalogue from 'controllers/plugins/__fixtures__/catalogue.json';
import pluginDetail from 'controllers/plugins/__fixtures__/plugin-detail.json';
import offlineDetail from 'controllers/plugins/__fixtures__/plugin-detail-offline.json';
import { PLUGIN_TIERS, PLUGIN_TRUST_TIERS } from 'common/constants/pluginTiers';
import { SHOW_MODAL } from 'controllers/modal/constants';
import { SERVER_SETTINGS_TAB_PAGE } from 'controllers/pages';
import { FEATURES } from 'common/constants/settingsTabs';
import { toAvailableRow } from '../pluginsCatalog/utils';
import { AvailablePluginDetail } from './availablePluginDetail';

jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: () => {} }),
}));

// the registry half of an unreachable registry's answer: the envelope and nothing under it
const emptyDetail = offlineDetail;

const availableRow = (id) => toAvailableRow(catalogue.available.find((entry) => entry.id === id));
const slack = availableRow('plugin-notify-slack');
const azure = availableRow('plugin-bts-azure');
// no fixture entry is a partner's, so the axis the catalogue does carry is turned to the value
// the frame shows rather than a row of this test's own making
const partner = { ...slack, trust: PLUGIN_TRUST_TIERS.PARTNER };

// what the page itself put on the store, as opposed to what it handed to its parent
const dispatched = [];
const store = createStore((state = {}, action) => {
  dispatched.push(action);
  return state;
});

const render = (props = {}) =>
  mount(
    <Provider store={store}>
      <IntlProvider locale="en" onError={() => {}}>
        <AvailablePluginDetail plugin={slack} detail={emptyDetail} {...props} />
      </IntlProvider>
    </Provider>,
  );

const find = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`);
const modals = () => dispatched.filter(({ type }) => type === SHOW_MODAL);

describe('AvailablePluginDetail', () => {
  beforeEach(() => {
    dispatched.length = 0;
  });

  // Available. Public (26918:4365): "Category: {group} │ Latest version: X" under the name
  test('the header carries the category and the version the registry publishes', () => {
    const wrapper = render();

    expect(find(wrapper, 'pluginMetaCategory').hostNodes().text()).toBe('Category: Notifications');
    expect(find(wrapper, 'pluginMetaVersion').hostNodes().text()).toBe('Latest version: 2.0.0');
  });

  // Available. Premium Locked (26918:4366): the trust mark and the pill both sit by the name
  test('the trust mark and the Premium pill sit in the title row', () => {
    const wrapper = render({ plugin: { ...azure, trust: PLUGIN_TRUST_TIERS.OFFICIAL } });
    const titleRow = wrapper.find('div.title-row');

    expect(titleRow.find('[data-automation-id="pluginTrustMark"]').hostNodes()).toHaveLength(1);
    expect(titleRow.find('[data-automation-id="pluginBadge"]').hostNodes().text()).toBe('Premium');
  });

  test('installing asks for the plugin the page is showing', () => {
    const onInstall = jest.fn();
    const wrapper = render({ onInstall });

    find(wrapper, 'installAction').first().prop('onClick')();

    expect(onInstall).toHaveBeenCalledWith(slack);
  });

  // An install is confirmed before it runs, and the page that owns the request is the page that
  // asks. Opening a dialog here as well would put two of them on screen for one click.
  test('the install is handed up, not decided here', () => {
    const wrapper = render({ onInstall: () => {} });

    find(wrapper, 'installAction').first().prop('onClick')();

    expect(modals()).toHaveLength(0);
  });

  // the premium enquiry is the page's own, which is what makes the absence above a decision
  test('the premium enquiry is the page’s own dialog', () => {
    const wrapper = render({ plugin: azure });

    find(wrapper, 'discoverPremiumAction').first().prop('onClick')();

    expect(modals()).toHaveLength(1);
  });

  // premium with a licence configured installs like any other plugin
  test('a premium plugin whose licence is configured offers Install', () => {
    const wrapper = render({ plugin: { ...azure, locked: false } });

    expect(azure.tier).toBe(PLUGIN_TIERS.PREMIUM);
    expect(find(wrapper, 'installAction')).not.toHaveLength(0);
    expect(find(wrapper, 'discoverPremiumAction')).toHaveLength(0);
  });

  // BA D1/D2: no Free pill and no "available with your current plan"; no line that says a
  // licence covers a premium plugin, since it is checked only at download. Only the locked case,
  // with no licence configured here, is told what it takes.
  describe('the access row', () => {
    const accessRow = (wrapper) => find(wrapper, 'pluginDetailAccessRow').hostNodes();
    const description = (wrapper) => find(wrapper, 'pluginDetailTierDescription').hostNodes();

    test('a free plugin shows no pill and no line', () => {
      const wrapper = render({ plugin: slack });

      expect(accessRow(wrapper)).toHaveLength(0);
      expect(wrapper.text()).not.toMatch(/\bFree\b|current plan/);
    });

    test('a premium plugin with no licence here shows the pill and says a licence is needed', () => {
      const wrapper = render({ plugin: azure });

      expect(azure.locked).toBe(true);
      expect(wrapper.find('span.premium-label')).not.toHaveLength(0);
      // Available. Premium Locked (26918:4366), as drawn
      expect(description(wrapper).text()).toBe('This plugin requires a license for installation.');
    });

    // US-PLG-MPK-009: the licence sentence is followed by Learn More, opened in a new tab
    test('a locked plugin links Learn More to the premium features docs', () => {
      const link = find(render({ plugin: azure }), 'pluginDetailLearnMore').hostNodes();

      expect(link.text()).toBe('Learn More');
      expect(link.prop('href')).toMatch(/^https:\/\/reportportal\.io\/docs\/premium-features\//);
      expect(link.prop('target')).toBe('_blank');
      expect(link.prop('rel')).toBe('noopener noreferrer');
    });

    test('a premium plugin with a licence here has no Learn More', () => {
      const wrapper = render({ plugin: { ...azure, locked: false } });

      expect(find(wrapper, 'pluginDetailLearnMore')).toHaveLength(0);
    });

    // the same place Manage License goes on an installed premium plugin
    test('Add License Key takes the admin to where licences are kept', () => {
      const wrapper = render({ plugin: azure });

      find(wrapper, 'addLicenceKeyAction').first().prop('onClick')();

      expect(dispatched.pop()).toEqual({
        type: SERVER_SETTINGS_TAB_PAGE,
        payload: { settingsTab: FEATURES },
      });
    });

    // a text button beside Discover Premium, as drawn, not an outlined one
    test('Add License Key is a text button', () => {
      const action = find(render({ plugin: azure }), 'addLicenceKeyAction').first();

      expect(action.prop('variant')).toBe('text');
    });

    test('a plugin that is not locked has no Add License Key', () => {
      expect(
        find(render({ plugin: { ...azure, locked: false } }), 'addLicenceKeyAction'),
      ).toHaveLength(0);
    });

    // every version is drawn with Install, and none can be taken while locked
    test('every version row shows Install, disabled', () => {
      const wrapper = render({ plugin: azure, detail: pluginDetail });
      const actions = find(wrapper, 'useVersionAction').hostNodes();

      expect(actions.length).toBeGreaterThan(0);
      expect(actions.everyWhere((node) => node.prop('disabled') === true)).toBe(true);
    });

    // The 32px between the header and Versions is the page's own gap: the stylesheet takes the
    // blocks' top margin off by position (`.head + *`), so the blocks have to come right after
    // the header.
    test('the blocks with the versions come right after the header', () => {
      const wrapper = render({ plugin: azure, detail: pluginDetail });
      const head = wrapper.find('div.head').first().getDOMNode();
      const versions = find(wrapper, 'pluginVersions').hostNodes().getDOMNode();

      expect(head.nextElementSibling.contains(versions)).toBe(true);
    });

    test('a premium plugin with a licence configured shows the pill and claims nothing', () => {
      const wrapper = render({ plugin: { ...azure, locked: false } });

      expect(wrapper.find('span.premium-label')).not.toHaveLength(0);
      expect(description(wrapper)).toHaveLength(0);
      expect(wrapper.text()).not.toMatch(/licen[cs]e (covers|is checked)|covers this plugin/i);
    });
  });

  // State. Loading (27399:15147): the frame keeps the header, drawn from the catalogue row, and
  // puts "Loading plugin details…" under the loader. Its SPEC (and BA D7) said to hide the header;
  // the drawn frame wins.
  test('loading keeps the header and names what it is waiting for', () => {
    const wrapper = render({ plugin: slack, loading: true });

    expect(find(wrapper, 'pluginDetailTitle').hostNodes().text()).toBe('Slack');
    expect(find(wrapper, 'installAction').hostNodes().prop('disabled')).toBe(false);
    expect(find(wrapper, 'pluginDetailLoader').hostNodes().text()).toBe('Loading plugin details…');
    // the frame draws nothing under the loader
    expect(find(wrapper, 'managingPluginsDocsLink')).toHaveLength(0);
  });

  // the catalogue row already knows this one does not run here, and the catalogue's Install is
  // off for it; the page must not offer it while the detail is still on its way
  test('while loading, a plugin the catalogue marks incompatible cannot be installed', () => {
    const wrapper = render({ plugin: { ...slack, compatible: false }, loading: true });

    expect(find(wrapper, 'installAction').hostNodes().prop('disabled')).toBe(true);
  });

  test('once loaded, the version list decides, not the catalogue row', () => {
    const wrapper = render({ plugin: { ...slack, compatible: false } });

    expect(find(wrapper, 'installAction').hostNodes().prop('disabled')).toBe(false);
  });

  test('a locked plugin keeps Discover Premium while loading', () => {
    const wrapper = render({ plugin: azure, loading: true });

    expect(find(wrapper, 'discoverPremiumAction')).not.toHaveLength(0);
  });

  // BA B5
  describe('the documentation footer', () => {
    const href = (wrapper, id) => find(wrapper, id).hostNodes().prop('href');

    test('names the managing-plugins page for every plugin', () => {
      expect(href(render(), 'managingPluginsDocsLink')).toBe(
        'https://reportportal.io/docs/integrations/ManagePlugins/',
      );
    });

    test("prefers the registry's homepage for the plugin's own page", () => {
      const wrapper = render({ plugin: azure, detail: pluginDetail });

      expect(href(wrapper, 'pluginDocsDocsLink')).toBe(pluginDetail.plugin.homepage);
    });

    test('falls back to the documentation map, and omits a Global link it cannot confirm', () => {
      const wrapper = render({ plugin: azure });

      expect(href(wrapper, 'pluginDocsDocsLink')).toBe(
        'https://reportportal.io/docs/integrations/bug-tracking/AzureDevOps/',
      );
      expect(find(wrapper, 'globalIntegrationsDocsLink')).toHaveLength(0);
    });

    test('is not drawn while loading', () => {
      expect(find(render({ loading: true }), 'pluginDocsFooter')).toHaveLength(0);
    });
  });

  test('a premium plugin with no licence can only be enquired about', () => {
    const wrapper = render({ plugin: azure });

    expect(find(wrapper, 'discoverPremiumAction')).not.toHaveLength(0);
    expect(find(wrapper, 'installAction')).toHaveLength(0);
  });

  // Plugin Detail. Available. Partner
  describe('the trust axis', () => {
    test('the header marks a partner plugin as one, and says what that means', () => {
      const mark = find(render({ plugin: partner }), 'pluginTrustMark').first();

      expect(mark.prop('data-trust')).toBe(PLUGIN_TRUST_TIERS.PARTNER);
      expect(mark.prop('title')).toBe(
        'Partner — published by a third-party vendor; reviewed by the ReportPortal team.',
      );
    });

    // the axes are independent, so the pricier one must not be able to answer for the other
    test('a partner plugin that is also premium states both', () => {
      const wrapper = render({ plugin: { ...azure, trust: PLUGIN_TRUST_TIERS.PARTNER } });

      expect(find(wrapper, 'pluginTrustMark').first().prop('data-trust')).toBe(
        PLUGIN_TRUST_TIERS.PARTNER,
      );
      expect(wrapper.find('span.premium-label')).not.toHaveLength(0);
    });

    test('a plugin the registry vouches for in no way this build knows carries no mark', () => {
      const wrapper = render({ plugin: { ...slack, trust: null } });

      expect(find(wrapper, 'pluginTrustMark')).toHaveLength(0);
    });

    // the header already states both axes; the blocks under it would only say it twice
    test('the blocks below do not repeat the tier the header carries', () => {
      const wrapper = render({ plugin: azure, detail: pluginDetail });

      expect(find(wrapper, 'pluginDetailTierRow')).toHaveLength(0);
    });
  });

  test('the registry blocks are part of the page', () => {
    expect(find(render({ detail: pluginDetail }), 'pluginVersions')).not.toHaveLength(0);
  });

  // The rows below disable a version that does not run here; the header's Install opens a
  // dialog over the same list, so with nothing in it that fits, the header is dead as well.
  describe('Install when no listed version fits', () => {
    // Jira Cloud as reported: built for 25.x, on an instance running 26.0
    const outgrown = {
      ...pluginDetail,
      versions: [
        { version: '5.13.1', compatible: false, requires: '>=25.0, <26.0', blocked: false },
        { version: '5.12.0', compatible: false, requires: '>=25.0, <26.0', blocked: false },
      ],
    };
    // the rendered <button>, not the kit component's prop: what the admin can actually press
    const installButton = (wrapper) => {
      const button = find(wrapper, 'installAction').hostNodes();

      expect(button).toHaveLength(1);
      return button.getDOMNode();
    };
    const reason = (wrapper) => find(wrapper, 'installUnavailableReason').hostNodes();

    test('is disabled, and says why under the button', () => {
      const wrapper = render({ detail: outgrown, productVersion: '26.0' });

      expect(installButton(wrapper).disabled).toBe(true);
      expect(reason(wrapper).text()).toBe('No published version runs on ReportPortal 26.0.');
    });

    test('without a release to name, it still says nothing can be installed', () => {
      const wrapper = render({ detail: outgrown });

      expect(installButton(wrapper).disabled).toBe(true);
      expect(reason(wrapper).text()).toBe(
        'No published version can be installed on this instance.',
      );
    });

    test('every version blocked is the same dead end, not a compatibility one', () => {
      const wrapper = render({
        detail: {
          ...pluginDetail,
          versions: [{ version: '1.6.0', compatible: true, blocked: true }],
        },
        productVersion: '26.0',
      });

      expect(installButton(wrapper).disabled).toBe(true);
      expect(reason(wrapper).text()).toBe(
        'No published version can be installed on this instance.',
      );
    });

    test('one version that runs is enough to keep it live', () => {
      const wrapper = render({
        detail: {
          ...outgrown,
          versions: [...outgrown.versions, { version: '5.11.0', compatible: true }],
        },
        productVersion: '26.0',
      });

      expect(installButton(wrapper).disabled).toBe(false);
      expect(reason(wrapper)).toHaveLength(0);
    });

    // service-api serialises with NON_NULL: an undecided verdict arrives as nothing, and is not
    // a refusal anywhere else on the page
    test('a verdict that never arrived does not disable it', () => {
      const wrapper = render({
        detail: { ...pluginDetail, versions: [{ version: '5.13.1' }] },
        productVersion: '26.0',
      });

      expect(installButton(wrapper).disabled).toBe(false);
    });

    // loading is covered above, so only the two settled states are asked here
    test('an answer that cannot be believed decides nothing', () => {
      [{ offline: true }, { failed: true }].forEach((state) => {
        const wrapper = render({ detail: outgrown, productVersion: '26.0', ...state });

        expect(installButton(wrapper).disabled).toBe(false);
        expect(reason(wrapper)).toHaveLength(0);
      });
    });

    test('the version rows agree with it', () => {
      const wrapper = render({ detail: outgrown, productVersion: '26.0' });

      const rows = find(wrapper, 'useVersionAction').hostNodes();

      expect(rows).toHaveLength(2);
      rows.forEach((row) => expect(row.prop('disabled')).toBe(true));
    });
  });

  // the page must not become a place where an unverifiable claim can still be read
  test('nothing registry-derived survives an offline registry', () => {
    const wrapper = render({
      detail: pluginDetail,
      offline: true,
      registryHost: offlineDetail.registry.host,
    });

    expect(find(wrapper, 'pluginVersions')).toHaveLength(0);
    expect(find(wrapper, 'pluginAdvisoryAlert')).toHaveLength(0);
    expect(find(wrapper, 'registryOfflineAlert')).not.toHaveLength(0);
  });
});
