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
import { BubblesLoader } from '@reportportal/ui-kit';
import {
  ALL_GROUP_TYPE,
  AUTHORIZATION_GROUP_TYPE,
  AVAILABLE_PLUGINS_TYPE,
  BTS_GROUP_TYPE,
  IMPORT_GROUP_TYPE,
  NOTIFICATION_GROUP_TYPE,
  OTHER_GROUP_TYPE,
} from 'common/constants/pluginsGroupTypes';
import { getPluginsFilter, PLUGIN_FILTER_GROUP_VALUES } from 'common/constants/pluginsFilter';
import catalogue from 'controllers/plugins/__fixtures__/catalogue.json';
import catalogueOffline from 'controllers/plugins/__fixtures__/catalogue-offline.json';
import { PLUGIN_TIERS, PLUGIN_TRUST_TIERS } from 'common/constants/pluginTiers';
import { EMAIL } from 'common/constants/pluginNames';
import { PLUGIN_TYPE_BUILTIN } from 'controllers/plugins/uiExtensions/constants';
import { EmptyPageState } from 'pages/common/emptyPageState';
import { PluginsCatalog } from './pluginsCatalog';
import { ROW_ACTIONS } from './utils';

// GET /plugin — the locally installed integration types. It is a different endpoint from the
// catalogue and has no wire fixture, so only the display name is invented here; everything the
// two responses have to agree on is taken from the catalogue row itself.
const DISPLAY_NAMES = {
  jira: 'Jira',
  rally: 'Rally',
  gitlab: 'GitLab',
  'sauce-labs': 'Sauce Labs',
  'custom-scanner': 'Custom Scanner',
};
const localPlugin = (row) => ({
  name: row.name,
  type: row.name.toUpperCase(),
  enabled: row.enabled,
  groupType: row.groupType,
  details: { name: DISPLAY_NAMES[row.name], version: row.version },
});

const installedRow = (name) => catalogue.installed.find((row) => row.name === name);
const availableEntry = (id) => catalogue.available.find((entry) => entry.id === id);
const slack = availableEntry('plugin-notify-slack');
const azure = availableEntry('plugin-bts-azure');

const defaultProps = {
  installedPlugins: catalogue.installed.map(localPlugin),
  marketplaceInstalled: catalogue.installed,
  availablePlugins: catalogue.available,
  loading: false,
  offline: false,
  registryHost: null,
  activeCategory: ALL_GROUP_TYPE,
  query: '',
  onRowAction: () => {},
};

const render = (props = {}) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <PluginsCatalog {...defaultProps} {...props} />
    </IntlProvider>,
  );

const group = (wrapper, name) =>
  wrapper.find(`[data-automation-id="pluginsGroup"][data-group="${name}"]`);
const groupNames = (wrapper) =>
  wrapper.find('[data-automation-id="pluginsGroup"]').map((node) => node.prop('data-group'));
const rowNames = (scope) =>
  scope.find('[data-automation-id="pluginRow"]').map((node) => node.find('.plugins-name').text());
const actions = (scope) =>
  scope.find('[data-automation-id="pluginRowAction"]').map((node) => node.prop('data-action'));
const listArea = (wrapper) => wrapper.find('[data-automation-id="catalogList"]').hostNodes();
const staleGroups = (wrapper) =>
  wrapper
    .find('[data-automation-id="catalogGroups"]')
    .hostNodes()
    .hasClass('plugins-catalog-groups-stale');
// enzyme's simulate() goes through findDOMNode, whose React 18 warning jestsetup turns into
// a throw, so handlers are invoked through the prop they are wired to instead
const click = (node) => node.prop('onClick')({ stopPropagation: () => {} });

describe('PluginsCatalog', () => {
  describe('Catalog.List.Default', () => {
    test('renders the Installed group before Available, each with its count', () => {
      const wrapper = render();

      expect(groupNames(wrapper)).toEqual([ALL_GROUP_TYPE, AVAILABLE_PLUGINS_TYPE]);
      expect(
        group(wrapper, ALL_GROUP_TYPE).find('[data-automation-id="pluginsGroupCount"]').text(),
      ).toBe('7');
      expect(
        group(wrapper, AVAILABLE_PLUGINS_TYPE)
          .find('[data-automation-id="pluginsGroupCount"]')
          .text(),
      ).toBe('3');
    });

    // EPMRPP-124280 #3: "Installed 7", "Available 3" — the design's names, no parentheses
    test('the groups are headed Installed and Available, with a bare count', () => {
      const wrapper = render();
      const heading = (name) => group(wrapper, name).find('h2').text();

      expect(heading(ALL_GROUP_TYPE)).toBe('Installed 7');
      expect(heading(AVAILABLE_PLUGINS_TYPE)).toBe('Available 3');
    });

    test('the Available group is the registry catalogue and nothing else', () => {
      const wrapper = render();

      expect(rowNames(group(wrapper, AVAILABLE_PLUGINS_TYPE))).toEqual([
        'Azure DevOps',
        'Slack',
        'Sauce Labs',
      ]);
      // a plugin the registry did not offer appears on the page under no heading
      expect(rowNames(wrapper)).not.toContain('Jira Cloud');
    });

    test('the row a plugin just landed in is marked, and only that one', () => {
      // The install moves the row from Available to Installed and the list reshuffles under the
      // user. The mark is the answer to "where did it go"; the toast says whether it worked.
      const row = installedRow('jira');
      const other = installedRow('rally');
      const wrapper = render({
        installedPlugins: [row, other].map(localPlugin),
        marketplaceInstalled: [row, other],
        availablePlugins: [],
        justInstalledId: row.marketplace.pluginId,
      });
      const marked = wrapper
        .find('[data-automation-id="pluginRow"]')
        .filterWhere((node) => node.prop('data-highlighted'));

      expect(marked).toHaveLength(1);
      expect(marked.find('.plugins-name').text()).toBe(DISPLAY_NAMES.jira);
    });

    test('nothing is marked when nothing was just installed', () => {
      const wrapper = render();

      expect(
        wrapper
          .find('[data-automation-id="pluginRow"]')
          .filterWhere((node) => node.prop('data-highlighted')),
      ).toHaveLength(0);
    });

    test('offers no sorting control', () => {
      expect(render().find('[data-automation-id="pluginsSorting"]')).toHaveLength(0);
    });

    test('no row carries a toggle: enable/disable lives on the plugin page', () => {
      // "ROWS: no toggle in the list" — the switcher is local state, and the catalogue is about
      // what the marketplace offers. Kills re-adding InputSwitcher to a row.
      const wrapper = render();

      expect(wrapper.find('InputSwitcher')).toHaveLength(0);
    });

    test('an installed plugin with no local display name is named by the registry', () => {
      // A PF4J plugin is identified by an id like "jira"; without the registry's name that id is
      // what the row prints, beside an available row reading "Azure DevOps". Kills dropping the
      // `marketplace?.name` step from getDisplayName.
      const row = installedRow('jira');
      const wrapper = render({
        installedPlugins: [{ ...localPlugin(row), details: { version: row.version } }],
        marketplaceInstalled: [row],
        availablePlugins: [],
      });

      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual([row.marketplace.name]);
    });

    test("ReportPortal's own name wins over the registry's", () => {
      // The rest of the product calls this plugin by its local name, and the catalogue must not
      // be the one screen that calls it something else. Kills swapping the fallback order.
      const row = installedRow('jira');
      const wrapper = render({
        installedPlugins: [localPlugin(row)],
        marketplaceInstalled: [row],
        availablePlugins: [],
      });

      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual([DISPLAY_NAMES.jira]);
    });

    test('a row shows the description, and shows none when there is none to show', () => {
      // Kills dropping the description element, and kills rendering an empty one for a plugin
      // the registry never described.
      const described = installedRow('jira');
      const bare = installedRow('gitlab');
      const wrapper = render({
        installedPlugins: [described, bare].map(localPlugin),
        marketplaceInstalled: [described, bare],
        availablePlugins: [],
      });
      const rows = group(wrapper, ALL_GROUP_TYPE).find('[data-automation-id="pluginRow"]');
      const rowNamed = (name) =>
        rows.filterWhere((node) => node.find('.plugins-name').text() === name);
      const descriptionOf = (row) => row.find('[data-automation-id="pluginDescription"]');

      expect(descriptionOf(rowNamed(DISPLAY_NAMES.jira)).text()).toBe(
        described.marketplace.description,
      );
      // gitlab is known only by its tombstone: a removed plugin has no catalogue entry left to
      // read a description from, so the row shows none rather than an empty line.
      expect(bare.marketplace.description).toBeUndefined();
      expect(descriptionOf(rowNamed(DISPLAY_NAMES.gitlab))).toHaveLength(0);
    });

    describe('an installed row the registry cannot describe', () => {
      const pluginText = 'Scans test results for known issues.';
      const withOwnDescription = (row, description = pluginText) => {
        const plugin = localPlugin(row);

        return { ...plugin, details: { ...plugin.details, description } };
      };
      const onlyRowDescription = (wrapper) =>
        group(wrapper, ALL_GROUP_TYPE)
          .find('[data-automation-id="pluginDescription"]')
          .hostNodes();

      test('a plugin the registry does not know shows its own description', () => {
        const scanner = installedRow('custom-scanner');
        const wrapper = render({
          installedPlugins: [withOwnDescription(scanner)],
          marketplaceInstalled: [scanner],
          availablePlugins: [],
        });

        expect(scanner.marketplace?.description).toBeUndefined();
        expect(onlyRowDescription(wrapper).text()).toBe(pluginText);
      });

      test('with the registry offline, a plugin it would describe shows its own description', () => {
        const jira = installedRow('jira');
        const wrapper = render({
          installedPlugins: [withOwnDescription(jira)],
          marketplaceInstalled: [jira],
          availablePlugins: [],
          offline: true,
        });

        expect(onlyRowDescription(wrapper).text()).toBe(pluginText);
      });

      // EPMRPP-124323: the text of GET /plugin, not the registry's, describes an installed plugin
      test("the plugin's own description comes ahead of the registry's", () => {
        const jira = installedRow('jira');
        const wrapper = render({
          installedPlugins: [withOwnDescription(jira)],
          marketplaceInstalled: [jira],
          availablePlugins: [],
        });

        expect(jira.marketplace.description).toBeTruthy();
        expect(onlyRowDescription(wrapper).text()).toBe(pluginText);
      });

      test("the registry's description is left for a plugin that has none of its own", () => {
        const jira = installedRow('jira');
        const wrapper = render({
          installedPlugins: [localPlugin(jira)],
          marketplaceInstalled: [jira],
          availablePlugins: [],
        });

        expect(onlyRowDescription(wrapper).text()).toBe(jira.marketplace.description);
      });

      test("the plugin's description is shown as text, never as markup", () => {
        const scanner = installedRow('custom-scanner');
        const wrapper = render({
          installedPlugins: [
            withOwnDescription(
              scanner,
              'Safe <img src="x" onerror="alert(1)"><script>alert(2)</script>text',
            ),
          ],
          marketplaceInstalled: [scanner],
          availablePlugins: [],
        });
        const description = onlyRowDescription(wrapper);

        expect(description.text()).toBe('Safe text');
        expect(description.find('img')).toHaveLength(0);
        expect(description.find('script')).toHaveLength(0);
      });
    });

    // EPMRPP-124322 #2: Catalog. List. Default draws Email Server with the official seal and a
    // description, and an Uploaded Manually row with a description but no seal
    describe('rows the registry does not list', () => {
      const email = {
        name: EMAIL,
        type: 'EMAIL',
        enabled: true,
        groupType: NOTIFICATION_GROUP_TYPE,
        pluginType: PLUGIN_TYPE_BUILTIN,
        details: { name: 'Email Server', version: '5.0.0' },
      };
      const grafanaText = 'Shows ReportPortal launch statistics on Grafana dashboards.';
      const grafana = {
        name: 'grafana',
        type: 'GRAFANA',
        enabled: true,
        groupType: OTHER_GROUP_TYPE,
        pluginType: 'EXTENSION',
        details: { name: 'Grafana', version: '1.0.0', description: grafanaText },
      };
      const rowOf = (wrapper, name) =>
        group(wrapper, ALL_GROUP_TYPE)
          .find('[data-automation-id="pluginRow"]')
          .filterWhere((node) => node.find('.plugins-name').text() === name);
      const trustMark = (row) => row.find('span[data-automation-id="pluginTrustMark"]');
      const descriptionOf = (row) =>
        row.find('[data-automation-id="pluginDescription"]').hostNodes();
      const renderBoth = (props = {}) =>
        render({
          installedPlugins: [email, grafana],
          marketplaceInstalled: catalogue.installed,
          availablePlugins: [],
          ...props,
        });

      test('Email Server, bundled with ReportPortal, carries the official seal', () => {
        const row = rowOf(renderBoth(), 'Email Server');

        expect(trustMark(row)).toHaveLength(1);
        expect(trustMark(row).prop('data-trust')).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
      });

      test('Email Server keeps its seal while the registry is offline', () => {
        const row = rowOf(renderBoth({ offline: true }), 'Email Server');

        expect(trustMark(row).prop('data-trust')).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
      });

      test("Email Server is described by ReportPortal's text when it carries none of its own", () => {
        const row = rowOf(renderBoth(), 'Email Server');

        expect(descriptionOf(row).text()).toMatch(
          /^Reinforce your ReportPortal instance with Email/,
        );
      });

      test('an Uploaded Manually row shows its own description and no seal', () => {
        const row = rowOf(renderBoth(), 'Grafana');

        expect(row.find('span[data-badge="UPLOADED_MANUALLY"]')).toHaveLength(1);
        expect(descriptionOf(row).text()).toBe(grafanaText);
        expect(trustMark(row)).toHaveLength(0);
      });
    });

    // EPMRPP-124280 #6: the design's title line is the name and its marks only. The registry's
    // author and the version are not printed beside the name; the version is its hover title.
    test('a row prints no author or version line beside the name', () => {
      const wrapper = render({ installedPlugins: [], marketplaceInstalled: [] });
      const row = group(wrapper, AVAILABLE_PLUGINS_TYPE)
        .find('[data-automation-id="pluginRow"]')
        .filterWhere((r) => r.text().includes(azure.name))
        .first();

      expect(azure.author).toBeTruthy();
      expect(row.text()).not.toContain(azure.author);
      expect(row.text()).not.toContain(azure.latestVersion);
      expect(row.find('[data-automation-id="pluginName"]').hostNodes().prop('title')).toBe(
        `Version ${azure.latestVersion}`,
      );
    });

    test('an available row shows the description the catalogue sent', () => {
      const wrapper = render({ installedPlugins: [], marketplaceInstalled: [] });
      const rows = group(wrapper, AVAILABLE_PLUGINS_TYPE).find('[data-automation-id="pluginRow"]');

      expect(rows.at(0).find('[data-automation-id="pluginDescription"]').text()).toBe(
        azure.description,
      );
    });
  });

  // Catalog.Row.All States — the "Installed · disabled" row.
  describe('Catalog.Row.disabled', () => {
    const disabledRow = (row) => ({ ...localPlugin(row), enabled: false });

    test('a switched-off plugin says so, where its action would have been', () => {
      // The toggle used to carry this and was removed from the row; without a state in its place
      // a disabled plugin is indistinguishable from a working one. Kills dropping getRowState.
      const row = installedRow('jira');
      const wrapper = render({
        installedPlugins: [disabledRow(row)],
        marketplaceInstalled: [row],
        availablePlugins: [],
      });
      const marker = wrapper.find('[data-automation-id="pluginRowState"]').first();

      expect(marker.prop('data-state')).toBe('DISABLED');
      expect(wrapper.find('[data-automation-id="pluginRowAction"]')).toHaveLength(0);
    });

    test('an enabled plugin keeps its action', () => {
      const row = installedRow('jira');
      const wrapper = render({
        installedPlugins: [localPlugin(row)],
        marketplaceInstalled: [row],
        availablePlugins: [],
      });

      expect(wrapper.find('[data-automation-id="pluginRowState"]')).toHaveLength(0);
      expect(actions(group(wrapper, ALL_GROUP_TYPE))).toEqual([ROW_ACTIONS.UPDATE]);
    });

    test('it survives an unreachable registry, unlike the marketplace badges', () => {
      // Local state, always knowable. The offline rule drops signals the registry vouches for;
      // whether an admin switched this plugin off is not one of them.
      const row = installedRow('jira');
      const wrapper = render({
        offline: true,
        registryHost: catalogueOffline.registry.host,
        installedPlugins: [disabledRow(row)],
        marketplaceInstalled: [row],
        availablePlugins: [],
      });

      expect(wrapper.find('[data-automation-id="pluginRowState"]').first().prop('data-state')).toBe(
        'DISABLED',
      );
      expect(wrapper.find('[data-automation-id="pluginBadge"]')).toHaveLength(0);
    });

    test('an available row never carries the state, whatever fields it happens to have', () => {
      const wrapper = render({
        installedPlugins: [],
        marketplaceInstalled: [],
        availablePlugins: [{ ...azure, enabled: false }],
      });

      expect(wrapper.find('[data-automation-id="pluginRowState"]')).toHaveLength(0);
    });
  });

  // Catalog.Row.All States — the row while its own install runs, and the row it failed for.
  describe('Catalog.Row.installing', () => {
    const installStates = (scope) =>
      scope.find('[data-automation-id="pluginRow"]').map((node) => node.prop('data-install-state'));
    const inFlight = (scope) => scope.find('[data-automation-id="pluginRowInstalling"]').first();

    test('the row says so where its action was, and leaves nothing to click again', () => {
      // Until the catalogue refetches, the row is the only place the click went. Kills dropping
      // the in-flight state, and kills leaving the action button rendered beside it.
      const onRowAction = jest.fn();
      const wrapper = render({
        installedPlugins: [],
        marketplaceInstalled: [],
        availablePlugins: [slack],
        installingIds: [slack.id],
        onRowAction,
      });

      expect(inFlight(wrapper).text()).toMatch(/installing/i);
      expect(inFlight(wrapper).find('button').prop('disabled')).toBe(true);
      expect(inFlight(wrapper).find('button').prop('onClick')).toBeUndefined();
      expect(actions(wrapper)).toEqual([]);
      expect(onRowAction).not.toHaveBeenCalled();
    });

    test('only the plugin being installed, not every row in the group', () => {
      const wrapper = render({
        installedPlugins: [],
        marketplaceInstalled: [],
        availablePlugins: [slack, { ...azure, locked: false }],
        installingIds: [slack.id],
      });

      expect(installStates(wrapper)).toEqual([undefined, 'INSTALLING']);
      expect(actions(wrapper)).toEqual([ROW_ACTIONS.INSTALL]);
    });

    test('an update in flight is marked on the installed row it was raised from', () => {
      // an update is the same install request, so the Installed group has the same state to show
      const wrapper = render({ availablePlugins: [], installingIds: ['plugin-bts-jira'] });
      const row = (name) =>
        group(wrapper, ALL_GROUP_TYPE)
          .find('[data-automation-id="pluginRow"]')
          .filterWhere((node) => node.find('.plugins-name').text() === name);

      expect(row(DISPLAY_NAMES.jira).prop('data-install-state')).toBe('INSTALLING');
      expect(actions(group(wrapper, ALL_GROUP_TYPE))).toEqual([]);
      // the id an install is matched on is the registry's, carried inside the marketplace block —
      // not the local plugin name, which the install endpoint knows nothing about
      expect(row(DISPLAY_NAMES.rally).prop('data-install-state')).toBeFalsy();
    });

    test('the local plugin name is not what an install is matched on', () => {
      // 'jira' is the local IntegrationType name; the registry knows it as 'plugin-bts-jira'
      const wrapper = render({ availablePlugins: [], installingIds: ['jira'] });
      const jira = group(wrapper, ALL_GROUP_TYPE)
        .find('[data-automation-id="pluginRow"]')
        .filterWhere((node) => node.find('.plugins-name').text() === DISPLAY_NAMES.jira);

      expect(jira.prop('data-install-state')).toBeFalsy();
    });

    test('a row the registry never matched carries no install state at all', () => {
      // it has no registry id, so it is neither the row being installed nor the one that failed;
      // kills comparing a missing id against a missing failure and calling the two equal
      const wrapper = render({
        offline: true,
        registryHost: catalogueOffline.registry.host,
        installedPlugins: catalogueOffline.installed.map(localPlugin),
        marketplaceInstalled: catalogueOffline.installed,
        availablePlugins: [],
        installFailedId: null,
      });

      expect(installStates(wrapper).filter(Boolean)).toEqual([]);
      expect(wrapper.find('span[data-automation-id="pluginRowInstallError"]')).toHaveLength(0);
    });
  });

  describe('Catalog.Row.install failed', () => {
    const failedProps = {
      installedPlugins: [],
      marketplaceInstalled: [],
      availablePlugins: [slack, { ...azure, locked: false }],
      installFailedId: slack.id,
    };

    test('the row it failed for says so, and keeps the action so it can be tried again', () => {
      // a failed install left no trace anywhere on the page: the toast is gone by the time the
      // user looks back at the list. Kills dropping the failed state from the row.
      const onRowAction = jest.fn();
      const wrapper = render({ ...failedProps, onRowAction });
      const rows = wrapper.find('[data-automation-id="pluginRow"]');
      const failed = rows.filterWhere((node) => node.prop('data-install-state') === 'FAILED');

      expect(failed).toHaveLength(1);
      expect(failed.find('.plugins-name').text()).toBe(slack.name);
      expect(failed.find('span[data-automation-id="pluginRowInstallError"]').text()).toMatch(
        /install failed/i,
      );

      click(failed.find('[data-automation-id="pluginRowAction"]').last().find('button'));
      expect(onRowAction).toHaveBeenCalledWith(
        ROW_ACTIONS.INSTALL,
        expect.objectContaining({ registryId: slack.id }),
      );
    });

    test('it is not the marketplace saying something about the plugin', () => {
      // the registry's own signals are the badges beside the name; a failed install of ours is
      // not one of them and must not be counted as one
      const wrapper = render(failedProps);

      // counted by what they are rather than how many: the tier badge shares the automation id,
      // and this test is about the install failure not joining the registry's own signals
      expect(wrapper.find('span[data-badge="ADVISORY"]')).toHaveLength(0);
      expect(wrapper.find('span[data-badge="BLOCKED"]')).toHaveLength(0);
      expect(wrapper.find('span[data-automation-id="pluginRowInstallError"]')).toHaveLength(1);
    });

    test('the row whose install is under way is not also shown as failed', () => {
      // the start of an install clears the failure in the store; the row picks the live state
      // whatever it is handed
      const wrapper = render({
        ...failedProps,
        installingIds: [slack.id],
      });

      expect(wrapper.find('span[data-automation-id="pluginRowInstallError"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="pluginRowInstalling"]').exists()).toBe(true);
    });
  });

  describe('Catalog.List.Loading', () => {
    test('only the list area waits', () => {
      const wrapper = render({ loading: true });

      expect(wrapper.find('[data-automation-id="catalogLoader"]')).toHaveLength(1);
      expect(groupNames(wrapper)).toEqual([]);
    });

    // EPMRPP-124282: the design's loading state, the dots loader with its caption
    test('the first load says what it is waiting for', () => {
      const wrapper = render({ loading: true });
      const loader = wrapper.find('[data-automation-id="catalogLoader"]').hostNodes();

      expect(loader.find(BubblesLoader)).toHaveLength(1);
      expect(loader.text()).toBe('Loading plugins…');
      expect(loader.prop('role')).toBe('status');
    });

    // a search over rows already on screen keeps them, dimmed, rather than blanking the list
    test('a refetch keeps the rows and shows no first-load caption', () => {
      const wrapper = render({ loading: true, refreshing: true });

      expect(wrapper.find('[data-automation-id="catalogLoader"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="catalogRefreshLoader"]').hostNodes()).toHaveLength(
        1,
      );
      expect(rowNames(wrapper).length).toBeGreaterThan(0);
    });

    test('uses the ui-kit loader instead of a skeleton', () => {
      const wrapper = render({ loading: true });

      expect(wrapper.find(BubblesLoader)).toHaveLength(1);
      expect(wrapper.find('[data-automation-id="catalogSkeleton"]')).toHaveLength(0);
    });

    test('the first load shows no rows and marks the list busy', () => {
      const wrapper = render({ loading: true });

      expect(rowNames(wrapper)).toEqual([]);
      expect(listArea(wrapper).prop('aria-busy')).toBe(true);
      expect(wrapper.find('[data-automation-id="catalogRefreshLoader"]')).toHaveLength(0);
    });
  });

  // a chip or a query refetches the catalogue: what is on screen stays, dimmed, so the click
  // visibly registered without the list flashing away
  describe('a refetch over rows already on screen', () => {
    const refreshing = { loading: true, refreshing: true };

    test('keeps the rows, dimmed and busy, with a compact loader instead of the full one', () => {
      const wrapper = render(refreshing);

      expect(groupNames(wrapper)).toEqual([ALL_GROUP_TYPE, AVAILABLE_PLUGINS_TYPE]);
      expect(staleGroups(wrapper)).toBe(true);
      expect(listArea(wrapper).prop('aria-busy')).toBe(true);
      expect(wrapper.find('[data-automation-id="catalogRefreshLoader"]').hostNodes()).toHaveLength(
        1,
      );
      expect(wrapper.find('[data-automation-id="catalogLoader"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="catalogSkeleton"]')).toHaveLength(0);
    });

    test('the locally held Installed half follows the new chip at once', () => {
      // the previous answer is still in the store for Available; the installed half is filtered
      // here, so it does not have to wait for the server
      const wrapper = render({ ...refreshing, activeCategory: BTS_GROUP_TYPE });

      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual([
        'GitLab',
        'Jira',
        'Rally',
        'Xray',
        'Zephyr',
      ]);
      expect(staleGroups(wrapper)).toBe(true);
    });

    test('waits for the answer instead of calling the narrowed view empty', () => {
      const wrapper = render({
        ...refreshing,
        activeCategory: AUTHORIZATION_GROUP_TYPE,
        query: 'nothing matches this',
        availablePlugins: [],
      });

      expect(wrapper.find('[data-automation-id="noCategoryResults"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="noSearchResults"]')).toHaveLength(0);
    });

    test('stale rows are out of the keyboard order as well as the pointer', () => {
      // pointer-events alone leaves Tab and Enter on a stale Install
      const groups = (wrapper) =>
        wrapper.find('[data-automation-id="catalogGroups"]').hostNodes().getDOMNode();

      expect(groups(render(refreshing)).hasAttribute('inert')).toBe(true);
      expect(groups(render()).hasAttribute('inert')).toBe(false);
    });

    test('announces the update to assistive technology', () => {
      const status = render(refreshing)
        .find('[data-automation-id="catalogRefreshLoader"]')
        .hostNodes();

      expect(status.prop('role')).toBe('status');
      expect(status.text()).toBe('Updating…');
    });

    test('an offline answer stays offline while the next one is awaited', () => {
      // spec rule 5: the refetch has not said the registry is back, so nothing on the stale
      // rows may claim a marketplace verdict, and the alert saying so stays up
      const wrapper = render({
        ...refreshing,
        offline: true,
        registryHost: catalogueOffline.registry.host,
        installedPlugins: catalogueOffline.installed.map(localPlugin),
        marketplaceInstalled: catalogueOffline.installed,
        availablePlugins: catalogueOffline.available,
      });

      expect(wrapper.find('[data-automation-id="registryOfflineAlert"]').exists()).toBe(true);
      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual(['Jira', 'Custom Scanner']);
      expect(wrapper.text()).not.toMatch(/uploaded manually/i);
      expect(wrapper.find('span[data-automation-id="pluginBadge"]')).toHaveLength(0);
    });

    test('the same list drops the stale treatment and the old rows when the answer lands', () => {
      const rerender = (wrapper, props) => {
        wrapper.setProps({ children: <PluginsCatalog {...defaultProps} {...props} /> });
        wrapper.update();
      };
      const groupsNode = (wrapper) =>
        wrapper.find('[data-automation-id="catalogGroups"]').hostNodes().getDOMNode();
      // the Notifications chip was just clicked: Available is still the answer for All
      const wrapper = render({ ...refreshing, activeCategory: NOTIFICATION_GROUP_TYPE });
      const node = groupsNode(wrapper);

      expect(rowNames(wrapper)).toEqual(['Azure DevOps', 'Slack', 'Sauce Labs']);
      expect(staleGroups(wrapper)).toBe(true);
      expect(node.hasAttribute('inert')).toBe(true);

      rerender(wrapper, { activeCategory: NOTIFICATION_GROUP_TYPE, availablePlugins: [slack] });

      // the very same element, not a fresh mount that never carried the treatment
      expect(groupsNode(wrapper)).toBe(node);
      expect(rowNames(wrapper)).toEqual(['Slack']);
      expect(staleGroups(wrapper)).toBe(false);
      expect(node.hasAttribute('inert')).toBe(false);
      expect(node.className).not.toContain('plugins-catalog-groups-stale');
      expect(listArea(wrapper).getDOMNode().getAttribute('aria-busy')).toBe('false');
      expect(wrapper.find('[data-automation-id="catalogRefreshLoader"]')).toHaveLength(0);
    });
  });

  describe('Catalog.List.Search Results', () => {
    test('the query narrows the locally held Installed group and the count follows', () => {
      // the Available group arrives already narrowed by GET /api/v1/plugins?q=
      const wrapper = render({ query: 'la', availablePlugins: [azure] });

      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual(['GitLab', 'Sauce Labs']);
      expect(rowNames(group(wrapper, AVAILABLE_PLUGINS_TYPE))).toEqual(['Azure DevOps']);
      expect(
        group(wrapper, ALL_GROUP_TYPE).find('[data-automation-id="pluginsGroupCount"]').text(),
      ).toBe('2');
    });

    test('the Available group is shown as the server returned it, not filtered again here', () => {
      // filtering it locally would hide rows the server matched on something other than the name
      const wrapper = render({ query: 'nothing matches this', availablePlugins: [slack] });

      expect(rowNames(group(wrapper, AVAILABLE_PLUGINS_TYPE))).toEqual(['Slack']);
    });

    test('a category chip narrows the locally held Installed group on top of the query', () => {
      const wrapper = render({ query: 'a', activeCategory: BTS_GROUP_TYPE, availablePlugins: [] });

      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual(['GitLab', 'Jira', 'Rally', 'Xray']);
      expect(group(wrapper, AVAILABLE_PLUGINS_TYPE)).toHaveLength(0);
    });

    // status is the two groups, not a chip: an `Installed` chip made one axis selectable in two
    // controls that then had to agree, and had nothing to filter on a screen with nothing installed
    test('status is not one of the chips', () => {
      const chips = getPluginsFilter(PLUGIN_FILTER_GROUP_VALUES).map((chip) => chip.value);

      expect(chips).not.toContain('INSTALLED');
    });

    // the order is fixed by the design rather than by the data, so it may not be sorted by count
    // or alphabetically
    test('the chips are the six the design fixes, in its order', () => {
      const chips = getPluginsFilter(PLUGIN_FILTER_GROUP_VALUES).map((chip) => chip.value);

      expect(chips).toEqual([
        ALL_GROUP_TYPE,
        BTS_GROUP_TYPE,
        NOTIFICATION_GROUP_TYPE,
        AUTHORIZATION_GROUP_TYPE,
        IMPORT_GROUP_TYPE,
        OTHER_GROUP_TYPE,
      ]);
    });
  });

  describe('Catalog.List.No Search Results', () => {
    const NO_RESULTS_COPY =
      "Your search or filter criteria didn't match any results. Please try different keywords or adjust your filter settings.";
    const zeroState = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`).hostNodes();

    // EPMRPP-124281: the design's Zero Form — illustration, "No results found", one sentence
    test('hides both groups and shows the design zero state', () => {
      // an empty result set from GET /api/v1/plugins?q=, and nothing installed matches either
      const wrapper = render({ query: 'nothing matches this', availablePlugins: [] });
      const zero = zeroState(wrapper, 'noSearchResults');

      expect(groupNames(wrapper)).toEqual([]);
      expect(zero).toHaveLength(1);
      expect(zero.find(EmptyPageState)).toHaveLength(1);
      expect(zero.find(EmptyPageState).prop('emptyIcon')).toBeTruthy();
      expect(zero.find('.label').text()).toBe('No results found');
      expect(zero.find('.description').text()).toBe(NO_RESULTS_COPY);
    });

    // as drawn: no buttons; the header search and the chips are the way to widen the view
    test('offers no buttons', () => {
      const wrapper = render({
        activeCategory: BTS_GROUP_TYPE,
        query: 'slack',
        availablePlugins: [],
      });
      const zero = zeroState(wrapper, 'noSearchResults');

      expect(zero.find('button')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="clearSearch"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="showAllCategories"]')).toHaveLength(0);
    });

    test('an empty catalogue with no query is not a no-results state', () => {
      const wrapper = render({ installedPlugins: [], availablePlugins: [], query: '' });

      expect(wrapper.find('[data-automation-id="noSearchResults"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="noCategoryResults"]')).toHaveLength(0);
    });

    // a chip narrows the page as a query does: a chip that matches nothing must not leave a blank
    // area that reads as a failed load
    test('a category with nothing installed or offered gets the same zero state', () => {
      const wrapper = render({ activeCategory: AUTHORIZATION_GROUP_TYPE, availablePlugins: [] });
      const zero = zeroState(wrapper, 'noCategoryResults');

      expect(groupNames(wrapper)).toEqual([]);
      expect(zero.find('.label').text()).toBe('No results found');
      expect(zero.find('.description').text()).toBe(NO_RESULTS_COPY);
    });

    test('no zero state while the registry request is in flight', () => {
      const wrapper = render({
        loading: true,
        activeCategory: AUTHORIZATION_GROUP_TYPE,
        query: 'x',
        availablePlugins: [],
      });

      expect(wrapper.find('[data-automation-id="noCategoryResults"]')).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="noSearchResults"]')).toHaveLength(0);
    });

    test('no zero state after a failure: the alert explains the empty page', () => {
      const wrapper = render({
        failed: true,
        installedPlugins: [],
        marketplaceInstalled: [],
        availablePlugins: [],
        activeCategory: AUTHORIZATION_GROUP_TYPE,
      });

      expect(wrapper.find('[data-automation-id="catalogueUnavailableAlert"]').exists()).toBe(true);
      expect(wrapper.find('[data-automation-id="noCategoryResults"]')).toHaveLength(0);
    });

    test('no zero state offline while the category still has installed rows', () => {
      const wrapper = render({
        offline: true,
        registryHost: catalogueOffline.registry.host,
        installedPlugins: catalogueOffline.installed.map(localPlugin),
        marketplaceInstalled: catalogueOffline.installed,
        availablePlugins: catalogueOffline.available,
        activeCategory: BTS_GROUP_TYPE,
      });

      expect(groupNames(wrapper)).toEqual([ALL_GROUP_TYPE]);
      expect(wrapper.find('[data-automation-id="noCategoryResults"]')).toHaveLength(0);
    });

    // offline the marketplace was not asked, so the zero state may not speak for it
    test('offline, the zero state claims nothing about the marketplace', () => {
      const wrapper = render({
        offline: true,
        registryHost: catalogueOffline.registry.host,
        installedPlugins: catalogueOffline.installed.map(localPlugin),
        marketplaceInstalled: catalogueOffline.installed,
        availablePlugins: [],
        activeCategory: AUTHORIZATION_GROUP_TYPE,
      });
      const text = zeroState(wrapper, 'noCategoryResults').text();

      expect(text).not.toMatch(/marketplace|catalogue/i);
    });
  });

  describe('Catalog.List.Nothing Installed', () => {
    test('renders no Installed heading and no placeholder for it', () => {
      const wrapper = render({ installedPlugins: [], marketplaceInstalled: [] });

      expect(groupNames(wrapper)).toEqual([AVAILABLE_PLUGINS_TYPE]);
      expect(group(wrapper, ALL_GROUP_TYPE)).toHaveLength(0);
    });
  });

  describe('Catalog.List.All Installed', () => {
    test('renders no Available heading when the registry offers nothing new', () => {
      const wrapper = render({ availablePlugins: [] });

      expect(groupNames(wrapper)).toEqual([ALL_GROUP_TYPE]);
      expect(group(wrapper, AVAILABLE_PLUGINS_TYPE)).toHaveLength(0);
    });
  });

  describe('row actions', () => {
    test('an available plugin offers Install', () => {
      const wrapper = render({ availablePlugins: [slack] });

      expect(actions(group(wrapper, AVAILABLE_PLUGINS_TYPE))).toEqual([ROW_ACTIONS.INSTALL]);
    });

    test('a locked premium plugin offers Discover Premium instead of Install', () => {
      const wrapper = render({ availablePlugins: [azure] });

      expect(actions(group(wrapper, AVAILABLE_PLUGINS_TYPE))).toEqual([
        ROW_ACTIONS.DISCOVER_PREMIUM,
      ]);
    });

    test('an installed plugin offers Update only when the registry announced one', () => {
      const wrapper = render({ availablePlugins: [] });

      expect(actions(group(wrapper, ALL_GROUP_TYPE))).toEqual([ROW_ACTIONS.UPDATE]);
    });

    test('Uninstall never appears in the list', () => {
      const wrapper = render();

      expect(actions(wrapper)).not.toContain('UNINSTALL');
      expect(wrapper.text()).not.toMatch(/uninstall/i);
    });

    test('the action reports which plugin it was raised for', () => {
      const onRowAction = jest.fn();
      const wrapper = render({ availablePlugins: [slack], onRowAction });

      click(wrapper.find('[data-automation-id="pluginRowAction"]').last().find('button'));

      expect(onRowAction).toHaveBeenCalledWith(
        ROW_ACTIONS.INSTALL,
        expect.objectContaining({ registryId: 'plugin-notify-slack', latestVersion: '2.0.0' }),
      );
    });

    // the registry id of an installed plugin is a marketplace-sourced fact and is carried
    // nowhere but inside the marketplace block; read from the row itself it is always absent,
    // and Update would then be raised for no plugin at all
    test('Update carries the registry id the marketplace block states', () => {
      const onRowAction = jest.fn();
      const wrapper = render({ availablePlugins: [], onRowAction });

      click(wrapper.find('[data-automation-id="pluginRowAction"]').last().find('button'));

      expect(onRowAction).toHaveBeenCalledWith(
        ROW_ACTIONS.UPDATE,
        expect.objectContaining({ registryId: 'plugin-bts-jira', updateAvailable: '1.6.0' }),
      );
    });
  });

  describe('Catalog.List.Registry Offline', () => {
    // the registry block is absent for every installed plugin while offline
    const offlineProps = {
      offline: true,
      registryHost: catalogueOffline.registry.host,
      installedPlugins: catalogueOffline.installed.map(localPlugin),
      marketplaceInstalled: catalogueOffline.installed,
      availablePlugins: catalogueOffline.available,
    };

    test('says the registry could not be reached', () => {
      const alert = render(offlineProps).find('[data-automation-id="registryOfflineAlert"]');

      expect(alert).toHaveLength(1);
      expect(alert.text()).toMatch(/could not be reached/i);
    });

    /**
     * The address is deliberately not named, and this used to name it. ADR-004 lets an enterprise
     * point the instance at its own registry, so a literal host is least useful to exactly the
     * customers most likely to see this alert: theirs is not an address anyone recognises, and
     * printing it invites a reader to go and check the wrong thing.
     *
     * Kills putting the host back, in the header or the body.
     */
    test('and does not name the address', () => {
      const alert = render(offlineProps).find('[data-automation-id="registryOfflineAlert"]');

      expect(alert.text()).not.toContain('marketplace.reportportal.io');
    });

    test('says that the absence of warnings is not an all-clear', () => {
      const alert = render(offlineProps).find('[data-automation-id="registryOfflineAlert"]');

      expect(alert.text()).toMatch(/not an all-clear/i);
    });

    test('does not render the Available group even with a stale catalogue in the store', () => {
      const wrapper = render({ ...offlineProps, availablePlugins: catalogue.available });

      expect(group(wrapper, AVAILABLE_PLUGINS_TYPE)).toHaveLength(0);
      expect(groupNames(wrapper)).toEqual([ALL_GROUP_TYPE]);
    });

    test('installed rows keep their names but lose every badge and action', () => {
      // the same plugins carry badges and an action while the registry answers
      const online = group(render({ availablePlugins: [] }), ALL_GROUP_TYPE);
      expect(online.find('span[data-automation-id="pluginBadge"]').length).toBeGreaterThan(0);
      expect(actions(online)).toEqual([ROW_ACTIONS.UPDATE]);

      const installed = group(render(offlineProps), ALL_GROUP_TYPE);

      expect(rowNames(installed)).toEqual(['Jira', 'Custom Scanner']);
      expect(actions(installed)).toEqual([]);
      expect(installed.find('span[data-automation-id="pluginBadge"]')).toHaveLength(0);
    });

    test('strips marketplace signals itself when the payload still carries them', () => {
      // service-api is expected to null the block, but the UI may not depend on it: nothing
      // marketplace-sourced is verifiable while offline, whatever the payload says
      const installed = group(
        render({
          offline: true,
          registryHost: catalogueOffline.registry.host,
          availablePlugins: [],
          marketplaceInstalled: catalogue.installed,
        }),
        ALL_GROUP_TYPE,
      );

      expect(actions(installed)).toEqual([]);
      expect(installed.find('span[data-automation-id="pluginBadge"]')).toHaveLength(0);
    });
  });

  describe('a catalogue request that failed outright', () => {
    // the fetch never produced a payload, so the store holds no registry data at all
    const failedProps = { failed: true, marketplaceInstalled: [], availablePlugins: [] };

    test('says the catalogue could not be loaded instead of showing a working page', () => {
      const alert = render(failedProps).find('[data-automation-id="catalogueUnavailableAlert"]');

      expect(alert).toHaveLength(1);
      expect(alert.text()).toMatch(/could not be loaded/i);
    });

    test('is not passed off as an offline registry', () => {
      const failed = render(failedProps);
      const offline = render({
        offline: true,
        registryHost: catalogueOffline.registry.host,
        marketplaceInstalled: catalogueOffline.installed,
      });

      expect(failed.find('[data-automation-id="registryOfflineAlert"]')).toHaveLength(0);
      expect(offline.find('[data-automation-id="catalogueUnavailableAlert"]')).toHaveLength(0);
      // offline the installed list is still authoritative; after a failure nothing is known
      expect(failed.find('[data-automation-id="catalogueUnavailableAlert"]').text()).toMatch(
        /out of date/i,
      );
      expect(offline.find('[data-automation-id="registryOfflineAlert"]').text()).not.toMatch(
        /out of date/i,
      );
    });

    test('renders no Available group and no marketplace signals on installed rows', () => {
      const wrapper = render({
        ...failedProps,
        // a payload left over from an earlier load must not be believed after a failure
        marketplaceInstalled: catalogue.installed,
        availablePlugins: catalogue.available,
      });

      expect(groupNames(wrapper)).toEqual([ALL_GROUP_TYPE]);
      expect(actions(group(wrapper, ALL_GROUP_TYPE))).toEqual([]);
      expect(
        group(wrapper, ALL_GROUP_TYPE).find('span[data-automation-id="pluginBadge"]'),
      ).toHaveLength(0);
    });

    test('offers a retry rather than leaving the page as the only account of itself', () => {
      const onRetry = jest.fn();
      const wrapper = render({ ...failedProps, onRetry });

      click(wrapper.find('[data-automation-id="retryCatalogue"]').last().find('button'));

      expect(onRetry).toHaveBeenCalled();
    });

    test('a failure is not a no-results state, even with a query on screen', () => {
      const wrapper = render({ ...failedProps, installedPlugins: [], query: 'jira' });

      expect(wrapper.find('[data-automation-id="noSearchResults"]')).toHaveLength(0);
    });
  });

  describe('an installed plugin with a ceiling but no verdict', () => {
    test('carries no incompatibility mark, unlike the plugin the registry refused', () => {
      const wrapper = render({ availablePlugins: [] });
      const rows = group(wrapper, ALL_GROUP_TYPE).find('[data-automation-id="pluginRow"]');
      const markOf = (name) =>
        rows
          .filterWhere((row) => rowNames(row).includes(name))
          .find('[data-automation-id="pluginIncompatibleMark"]');

      expect(markOf('Zephyr')).toHaveLength(1);
      expect(markOf('Xray')).toHaveLength(0);
    });
  });

  describe('an installed plugin the registry could not match', () => {
    test('claims no marketplace signal, and says why it has none', () => {
      const wrapper = render({
        availablePlugins: [],
        // gitlab is missing from the merged response altogether; custom-scanner is in it but
        // matched no registry entry, so it carries no marketplace block
        marketplaceInstalled: catalogue.installed.filter((row) => row.name !== 'gitlab'),
      });
      const rows = group(wrapper, ALL_GROUP_TYPE).find('[data-automation-id="pluginRow"]');
      const [absent, matched, , unmatched] = [rows.at(0), rows.at(1), rows.at(2), rows.at(5)];

      expect(rowNames(group(wrapper, ALL_GROUP_TYPE))).toEqual([
        'GitLab',
        'Jira',
        'Rally',
        'Xray',
        'Zephyr',
        'Custom Scanner',
        'Sauce Labs',
      ]);
      const signals = (row) =>
        row.find('span[data-badge="ADVISORY"]').length +
        row.find('span[data-badge="BLOCKED"]').length +
        row.find('span[data-badge="REMOVED"]').length;

      expect(signals(matched)).toBeGreaterThan(0);
      expect(matched.find('[data-automation-id="pluginRowAction"]')).toHaveLength(1);
      // neither row may borrow another plugin's signals
      expect(signals(unmatched)).toBe(0);
      expect(unmatched.find('[data-automation-id="pluginRowAction"]')).toHaveLength(0);
      expect(signals(absent)).toBe(0);
      expect(absent.find('[data-automation-id="pluginRowAction"]')).toHaveLength(0);

      // but silence is not all they say. While the registry is answering, an id it does not list
      // is a plugin that came from a .jar, and the row says so rather than looking merely empty —
      // which is what an offline row looks like, for a different reason.
      expect(unmatched.find('span[data-badge="UPLOADED_MANUALLY"]')).toHaveLength(1);
      expect(absent.find('span[data-badge="UPLOADED_MANUALLY"]')).toHaveLength(1);
    });

    test('an installed plugin that carries a tier field is still an installed row', () => {
      // rows are classified by an explicit kind, not by a field the local plugin may grow
      const wrapper = render({
        installedPlugins: [{ ...localPlugin(installedRow('jira')), tier: PLUGIN_TIERS.PREMIUM }],
        marketplaceInstalled: [installedRow('jira')],
        availablePlugins: [],
      });
      const row = group(wrapper, ALL_GROUP_TYPE).find('[data-automation-id="pluginRow"]').at(0);

      // BLOCKED rather than ADVISORY because this fixture row is both, and a row shows the worst
      // one only. What this test is about is that the row stayed an installed row: it is in the
      // Installed group and offers an update, not an install.
      expect(row.find('span[data-badge="BLOCKED"]')).toHaveLength(1);
      expect(group(wrapper, AVAILABLE_PLUGINS_TYPE)).toHaveLength(0);
      expect(actions(group(wrapper, ALL_GROUP_TYPE))).toEqual([ROW_ACTIONS.UPDATE]);
    });
  });
});
