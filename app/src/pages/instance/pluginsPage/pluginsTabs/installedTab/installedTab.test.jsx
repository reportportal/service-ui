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
import { createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { BTS_GROUP_TYPE, ALL_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import { MARKETPLACE_CATALOGUE_STATE } from 'controllers/plugins';
import {
  FETCH_MARKETPLACE_CATALOGUE,
  FETCH_MARKETPLACE_PLUGIN_DETAIL,
  INSTALL_MARKETPLACE_PLUGIN,
} from 'controllers/plugins/constants';
import { SHOW_MODAL } from 'controllers/modal/constants';
import { PLUGIN_TYPE_BUILTIN } from 'controllers/plugins/uiExtensions/constants';
import { SERVER_SETTINGS_TAB_PAGE } from 'controllers/pages';
import { PremiumPromoModal } from 'components/premiumPromoModal';
import { BigButton } from 'components/buttons/bigButton';
import { referenceDictionary } from 'common/utils/referenceDictionary';
import catalogue from 'controllers/plugins/__fixtures__/catalogue.json';
import catalogueOffline from 'controllers/plugins/__fixtures__/catalogue-offline.json';
import pluginDetail from 'controllers/plugins/__fixtures__/plugin-detail.json';
import { PluginsCatalog, ROW_ACTIONS } from '../../pluginsCatalog';
import { getDisplayName, mergeInstalledRows, toAvailableRow } from '../../pluginsCatalog/utils';
import { IntegrationInfoContainer } from 'components/integrations/containers';
import { PluginsFilter } from '../../pluginsFilter';
import { PluginsPageHeader } from '../../pluginsPageHeader';
import { ActionPanel } from '../../actionPanel';
import { PluginMarketplaceBlocks } from '../../pluginMarketplaceBlocks';
import { PluginConfirmModal } from '../../modals/pluginConfirmModal';
import { InstalledTab } from './installedTab';

const marketplaceState = (overrides = {}) => ({
  catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADED_ONLINE,
  registry: catalogue.registry,
  instance: catalogue.instance,
  installed: [],
  available: [],
  error: null,
  installing: [],
  query: { q: null, category: null },
  ...overrides,
});

// GET /plugin — the locally installed integration type, the half no catalogue fixture covers
const localJira = {
  name: 'jira',
  enabled: true,
  groupType: BTS_GROUP_TYPE,
  pluginType: BTS_GROUP_TYPE,
  details: { name: 'Jira', version: '1.5.2' },
};
// the rows the catalogue itself builds, from the responses service-api really sends
const installedRowFrom = (response) => mergeInstalledRows([localJira], response.installed)[0];
const availableRowFrom = (id) =>
  toAvailableRow(catalogue.available.find((entry) => entry.id === id));

// showModalAction carries the modal as a React element on the action, so the assertions read
// its type and props rather than a component name.
const shownModal = (of) => of(SHOW_MODAL).pop().payload.activeModal.component;
// the confirmation is the app's shared dialog, so what was asked is its data, not a component
// Two shapes reach the modal action: the app's shared dialog, raised by id with its data beside
// it, and this page's own dialogs, raised as an element carrying data as a prop. What a test wants
// to know is the same either way — what was asked — so this reads whichever shape arrived.
const confirmation = (of) => {
  const activeModal = of(SHOW_MODAL).pop().payload.activeModal;

  return activeModal.component
    ? { id: null, data: activeModal.component.props.data }
    : activeModal;
};

// the installed plugin subpage also renders the integration sections, which read these slices
const restOfState = {
  location: { payload: {} },
  user: { info: { userRole: 'ADMINISTRATOR', assignedOrganizations: {}, assignedProjects: {} } },
};

// the plugin page's registry answer for Jira, with the version list a test needs
const jiraDetailWith = (versions) => ({
  detailState: MARKETPLACE_CATALOGUE_STATE.LOADED_ONLINE,
  registry: pluginDetail.registry,
  plugin: pluginDetail.plugin,
  versions,
});
const upgradable = [
  { version: '1.7.0', compatible: false },
  { version: '1.6.0', compatible: true },
  { version: '1.5.2', compatible: true },
];

const render = (
  marketplace = marketplaceState(),
  marketplacePluginDetail = {},
  morePluginsState = {},
) => {
  const dispatched = [];
  const initial = {
    ...restOfState,
    plugins: {
      marketplace,
      marketplacePluginDetail,
      integrations: { globalIntegrations: [], projectIntegrations: [] },
      ...morePluginsState,
    },
  };
  const store = createStore((state = initial, action) => {
    dispatched.push(action);
    return state;
  });
  const wrapper = mount(
    <Provider store={store}>
      <IntlProvider locale="en" onError={() => {}}>
        <InstalledTab filterItems={[BTS_GROUP_TYPE]} plugins={[]} />
      </IntlProvider>
    </Provider>,
  );

  const call = (component, prop, ...args) => {
    act(() => {
      wrapper.find(component).first().prop(prop)(...args);
    });
    wrapper.update();
  };
  const lastRequest = () =>
    dispatched.filter(({ type }) => type === FETCH_MARKETPLACE_CATALOGUE).pop()?.payload;
  const requestCount = () =>
    dispatched.filter(({ type }) => type === FETCH_MARKETPLACE_CATALOGUE).length;
  const of = (type) => dispatched.filter((action) => action.type === type);

  return { wrapper, call, lastRequest, requestCount, of };
};

describe('InstalledTab', () => {
  // on top of the notices jestsetup already drops: react-popper updates after the test ends, and
  // InstancesSection — a component this page only mounts — requires a prop nobody passes it
  const consoleError = console.error;
  const knownNoise = (message, rest) =>
    (message.includes('was not wrapped in act') &&
      rest.some((arg) => /Popper/.test(String(arg)))) ||
    rest.some((arg) => /`userRole` is marked as required/.test(String(arg)));

  beforeAll(() => {
    console.error = (message, ...rest) => {
      if (typeof message === 'string' && knownNoise(message, rest)) {
        return;
      }
      consoleError(message, ...rest);
    };
  });

  afterAll(() => {
    console.error = consoleError;
  });

  // EPMRPP-124280 #1: the page header carries the search and the upload control
  describe('the page header', () => {
    test('searching from the header asks the server, as the list search did', () => {
      const { call, lastRequest } = render();

      call(PluginsPageHeader, 'onQueryChange', 'jir');

      expect(lastRequest()).toEqual({ q: 'jir', category: null, debounced: true });
    });

    test('the header offers search and Upload Plugin on the list', () => {
      const { wrapper } = render();
      const header = wrapper.find(PluginsPageHeader).first();

      expect(header.prop('showSearch')).toBe(true);
      expect(header.find('[data-automation-id="pluginsSearch"]').hostNodes()).toHaveLength(1);
      // the chips are the content column's own line, not part of the header
      expect(header.find(PluginsFilter)).toHaveLength(0);

      expect(header.find(ActionPanel)).toHaveLength(1);
      expect(header.find(ActionPanel).text()).toContain('Upload Plugin');
    });

    test('upload switched off on the instance leaves no control at all', () => {
      const { wrapper } = render(
        marketplaceState({ instance: { ...catalogue.instance, uploadAllowed: false } }),
      );

      expect(wrapper.find(ActionPanel)).toHaveLength(0);
    });

    // Plugin Detail. Installed (27032:9186): the plugin's own header band takes the page header's
    // place, so there is neither a "Plugins" title nor a list to search
    test("an installed plugin's own page has its header band instead of the page header", () => {
      const { wrapper, call } = render();

      call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));

      expect(wrapper.find(PluginsPageHeader)).toHaveLength(0);
      expect(wrapper.find(ActionPanel)).toHaveLength(0);
      expect(wrapper.find('[data-automation-id="pluginDetailHeader"]').hostNodes()).toHaveLength(1);
    });
  });

  // Plugin Detail. Installed (27032:9186): a full-width white band holds the breadcrumb, the
  // plugin's header and its actions; everything else sits under it, in the content column
  describe('the header band of an installed plugin', () => {
    const open = () => {
      const rendered = render();
      rendered.call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));
      const band = rendered.wrapper.find('[data-automation-id="pluginDetailHeader"]').hostNodes();
      const body = rendered.wrapper.find('[data-automation-id="pluginDetailBody"]').hostNodes();

      return { band, body };
    };

    test('holds the breadcrumb, the name and the actions', () => {
      const { band } = open();

      expect(band.find('.simple-breadcrumbs')).not.toHaveLength(0);
      expect(band.find('h2').first().text()).toBe('Jira');
      expect(band.find('[data-automation-id="infoSectionActions"]').hostNodes()).toHaveLength(1);
      expect(band.find('[data-automation-id="pluginEnabledToggle"]').hostNodes()).toHaveLength(1);
    });

    // the column's own 32px is the whole gap under the band; the first block's margin is taken
    // off by the body's class, whatever that block is
    test('the body is the band-body column', () => {
      const { body } = open();

      const column = body.find('.band-body').hostNodes();
      expect(column).toHaveLength(1);
      // the blocks are its direct children, so `> :first-child` reaches the first of them
      expect(
        column.getDOMNode().firstElementChild.closest('[data-automation-id="pluginDetailBody"]'),
      ).toBe(body.getDOMNode());
    });

    test('is not inside the content column, and the body is not inside it', () => {
      const { band, body } = open();

      expect(band.closest('.plugins-wrapper')).toHaveLength(0);
      expect(body.find('[data-automation-id="pluginDetailHeader"]')).toHaveLength(0);
      expect(band.find('[data-automation-id="pluginDetailBody"]')).toHaveLength(0);
    });

    test('leaves the integrations, the uninstall block and the docs links to the body', () => {
      const { band, body } = open();

      expect(body.text()).toContain('Uninstall plugin');
      expect(body.find('[data-automation-id="managingPluginsDocsLink"]').hostNodes()).toHaveLength(
        1,
      );
      expect(band.text()).not.toContain('Uninstall plugin');
    });
  });

  // Plugin Detail. Available (26918:4365, 26918:4366): a full-width white band holds the
  // breadcrumb, the plugin's header and its install action; the rest sits under it, in the
  // content column, and the "Plugins" page header is not drawn
  describe('the header band of an available plugin', () => {
    const open = () => {
      const rendered = render();
      rendered.call(
        PluginsCatalog,
        'onAvailableItemClick',
        availableRowFrom('plugin-notify-slack'),
      );
      const band = rendered.wrapper.find('[data-automation-id="pluginDetailHeader"]').hostNodes();
      const body = rendered.wrapper.find('[data-automation-id="pluginDetailBody"]').hostNodes();

      return { wrapper: rendered.wrapper, band, body };
    };

    test('takes the place of the page header', () => {
      const { wrapper, band } = open();

      expect(band).toHaveLength(1);
      expect(wrapper.find(PluginsPageHeader)).toHaveLength(0);
    });

    test('holds the breadcrumb, the name and the install action', () => {
      const { band } = open();

      expect(band.find('.simple-breadcrumbs')).not.toHaveLength(0);
      expect(band.find('[data-automation-id="pluginDetailTitle"]').hostNodes().text()).toBe(
        'Slack',
      );
      expect(band.find('[data-automation-id="installAction"]').hostNodes()).toHaveLength(1);
    });

    test('is not inside the content column, and the body is not inside it', () => {
      const { band, body } = open();

      expect(band.closest('.plugins-wrapper')).toHaveLength(0);
      expect(band.find('[data-automation-id="pluginDetailBody"]')).toHaveLength(0);
      expect(body.find('[data-automation-id="pluginDetailHeader"]')).toHaveLength(0);
      expect(body.find('[data-automation-id="managingPluginsDocsLink"]').hostNodes()).toHaveLength(
        1,
      );
      expect(band.find('[data-automation-id="managingPluginsDocsLink"]')).toHaveLength(0);
    });
  });

  test('asks the server for the catalogue on mount', () => {
    const { requestCount } = render();

    expect(requestCount()).toBe(1);
  });

  test('sends the query to the server, debounced, instead of filtering one fetch locally', () => {
    const { call, lastRequest } = render();

    call(PluginsPageHeader, 'onQueryChange', 'jir');

    expect(lastRequest()).toEqual({ q: 'jir', category: null, debounced: true });
  });

  test('a blank query asks for the whole catalogue again', () => {
    const { call, lastRequest } = render();

    call(PluginsPageHeader, 'onQueryChange', '   ');

    expect(lastRequest()).toEqual({ q: null, category: null, debounced: true });
  });

  test('sends the category chip to the server without waiting, keeping the query on screen', () => {
    // the query has matches, so the chips stay on screen (EPMRPP-124321)
    const { call, lastRequest } = render(marketplaceState({ available: catalogue.available }));

    call(PluginsPageHeader, 'onQueryChange', 'jir');
    call(PluginsFilter, 'onFilterChange', BTS_GROUP_TYPE);

    expect(lastRequest()).toEqual({ q: 'jir', category: BTS_GROUP_TYPE, debounced: undefined });
  });

  // `All` is the absence of a category, not a category named All — so going back to it has to
  // clear the one the server is filtering on, rather than send a seventh value it cannot resolve
  test('the synthetic All chip clears the category instead of being sent as one', () => {
    const { call, lastRequest } = render();

    call(PluginsFilter, 'onFilterChange', BTS_GROUP_TYPE);
    expect(lastRequest()).toEqual({ q: null, category: BTS_GROUP_TYPE, debounced: undefined });

    call(PluginsFilter, 'onFilterChange', ALL_GROUP_TYPE);

    expect(lastRequest()).toEqual({ q: null, category: null, debounced: undefined });
  });

  // EPMRPP-124282: only the list area waits; the header and the chips render straight away
  test('the first load keeps the header and the chips on screen', () => {
    const { wrapper } = render(
      marketplaceState({ catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADING }),
    );

    expect(wrapper.find(PluginsPageHeader)).toHaveLength(1);
    expect(wrapper.find(PluginsFilter)).toHaveLength(1);
    expect(wrapper.find('[data-automation-id="catalogLoader"]').hostNodes().text()).toBe(
      'Loading plugins…',
    );
  });

  // a refetch over an answer already on screen waits exactly as the first request does
  test('a refetch over a loaded catalogue shows the same loader as the first request', () => {
    const loading = { catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADING };
    const first = render(marketplaceState(loading)).wrapper;
    const refetch = render(marketplaceState({ ...loading, answered: true })).wrapper;

    [first, refetch].forEach((wrapper) => {
      expect(wrapper.find(PluginsCatalog).first().prop('loading')).toBe(true);
      expect(wrapper.find(PluginsFilter)).toHaveLength(1);
      expect(wrapper.find('[data-automation-id="catalogLoader"]').hostNodes().text()).toBe(
        'Loading plugins…',
      );
    });
  });

  test('a failed catalogue reaches the screen, and its retry asks again', () => {
    const { wrapper, call, lastRequest } = render(
      marketplaceState({
        catalogueState: MARKETPLACE_CATALOGUE_STATE.FAILED,
        error: 'Network Error',
      }),
    );
    const catalogue = wrapper.find(PluginsCatalog).first();

    expect(catalogue.prop('failed')).toBe(true);
    expect(catalogue.prop('offline')).toBe(false);

    call(PluginsCatalog, 'onRetry');

    expect(lastRequest()).toEqual({ q: null, category: null, debounced: undefined });
  });

  // EPMRPP-124321: Catalog. List. No Search Results (27048:39186) draws the zero state with no
  // Categories row above it
  describe('Catalog.List.No Search Results', () => {
    const categories = (wrapper) => wrapper.find(PluginsFilter);
    const mobileCategories = (wrapper) => wrapper.find('.plugins-filter-mobile').hostNodes();
    const zeroState = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`).hostNodes();

    test('a search that matches nothing hides the Categories row', () => {
      const { wrapper, call } = render();

      call(PluginsPageHeader, 'onQueryChange', 'nothing matches this');

      expect(zeroState(wrapper, 'noSearchResults')).toHaveLength(1);
      expect(categories(wrapper)).toHaveLength(0);
      expect(mobileCategories(wrapper)).toHaveLength(0);
      expect(wrapper.text()).not.toContain('Categories:');
    });

    test('clearing the query brings the Categories row back', () => {
      const { wrapper, call } = render();

      call(PluginsPageHeader, 'onQueryChange', 'nothing matches this');
      call(PluginsPageHeader, 'onQueryChange', '');

      expect(categories(wrapper)).toHaveLength(1);
      expect(mobileCategories(wrapper)).toHaveLength(1);
    });

    test('a search with matches keeps the Categories row', () => {
      const { wrapper, call } = render(marketplaceState({ available: catalogue.available }));

      call(PluginsPageHeader, 'onQueryChange', 'slack');

      expect(zeroState(wrapper, 'noSearchResults')).toHaveLength(0);
      expect(categories(wrapper)).toHaveLength(1);
    });

    // no frame draws a chip with no match, and without the chips there is no way back to the
    // other categories, so the chip-only zero state keeps them
    test('a chip that matches nothing keeps the Categories row', () => {
      const { wrapper, call } = render();

      call(PluginsFilter, 'onFilterChange', BTS_GROUP_TYPE);

      expect(zeroState(wrapper, 'noCategoryResults')).toHaveLength(1);
      expect(categories(wrapper)).toHaveLength(1);
    });

    test('a search still in flight keeps the Categories row above the loader', () => {
      const { wrapper, call } = render(
        marketplaceState({ catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADING }),
      );

      call(PluginsPageHeader, 'onQueryChange', 'nothing matches this');

      expect(wrapper.find('[data-automation-id="catalogLoader"]').hostNodes()).toHaveLength(1);
      expect(categories(wrapper)).toHaveLength(1);
    });

    test('a failed search keeps the Categories row under its alert', () => {
      const { wrapper, call } = render(
        marketplaceState({ catalogueState: MARKETPLACE_CATALOGUE_STATE.FAILED, error: 'Error' }),
      );

      call(PluginsPageHeader, 'onQueryChange', 'nothing matches this');

      expect(zeroState(wrapper, 'noSearchResults')).toHaveLength(0);
      expect(categories(wrapper)).toHaveLength(1);
    });
  });

  // Catalog.List.Upload Disabled — "identical to Default except the Upload Plugin control is
  // absent from the header. Do not replace the control with a disabled state; it is not a
  // permission error, the capability is simply off."
  describe('Catalog.List.Upload Disabled', () => {
    const uploadControl = (wrapper) => wrapper.find('ActionPanel');

    test('the control is there when the instance allows a hand-uploaded jar', () => {
      expect(uploadControl(render().wrapper).length).toBeGreaterThan(0);
    });

    test('the control is absent — not disabled — when the instance does not', () => {
      const { wrapper } = render(marketplaceState({ instance: { uploadAllowed: false } }));

      expect(uploadControl(wrapper)).toHaveLength(0);
    });

    test('an older service-api that sends no instance block keeps the control', () => {
      // A missing key must not read as "forbidden": losing the escape valve to a field that was
      // never sent is worse than showing a control the instance would refuse.
      const { wrapper } = render(marketplaceState({ instance: undefined }));

      expect(uploadControl(wrapper).length).toBeGreaterThan(0);
    });
  });

  describe('the plugin page', () => {
    const slackRow = availableRowFrom('plugin-notify-slack');

    test('opening a plugin asks the registry about that plugin', () => {
      const { call, of } = render();

      call(PluginsCatalog, 'onAvailableItemClick', slackRow);

      expect(of(FETCH_MARKETPLACE_PLUGIN_DETAIL).pop().payload).toBe('plugin-notify-slack');
    });

    // the store keeps installs by registry id, and a catalogue row has no other id
    test('a plugin being installed reads as installing on its page', () => {
      const { wrapper, call } = render(marketplaceState({ installing: ['plugin-notify-slack'] }));

      call(PluginsCatalog, 'onAvailableItemClick', slackRow);

      expect(wrapper.find('AvailablePluginDetail').prop('installing')).toBe(true);
    });

    // the registry id of an installed plugin is carried inside its marketplace block; read from
    // anywhere else every installed plugin looks like one the registry has never heard of
    test('opening a matched installed plugin asks the registry about it', () => {
      const { wrapper, call, of } = render();

      call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));

      expect(of(FETCH_MARKETPLACE_PLUGIN_DETAIL).pop().payload).toBe('plugin-bts-jira');
      expect(wrapper.find('[data-automation-id="pluginUnmatchedAlert"]')).toHaveLength(0);
    });

    // Installed. Integrations Empty (26918:4368): "Category: {group} │ Current version: X"
    test('an installed plugin names its category and the version running here', () => {
      const { wrapper, call } = render();

      call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));
      const meta = (id) => wrapper.find(`[data-automation-id="${id}"]`).hostNodes().text();

      expect(meta('pluginMetaCategory')).toBe('Category: Bug Tracking Systems');
      expect(meta('pluginMetaVersion')).toBe('Current version: 1.5.2');
    });

    // Installed. Core (27032:9148): a bundled plugin carries the Official seal by its name too
    test('a plugin bundled with ReportPortal shows the Official seal by its name', () => {
      const { wrapper, call } = render();
      const bundled = mergeInstalledRows(
        [{ ...localJira, pluginType: PLUGIN_TYPE_BUILTIN }],
        catalogueOffline.installed,
      )[0];

      call(PluginsCatalog, 'onInstalledItemClick', bundled);
      const titleRow = wrapper.find('[data-automation-id="infoSectionTitleRow"]').hostNodes();

      expect(titleRow.find('[data-automation-id="pluginTrustMark"]').hostNodes()).toHaveLength(1);
    });

    // Installed. Integrations Empty (26918:4368)
    describe('a plugin with no integration yet', () => {
      // the row as the catalogue merges it, with the names of the plugins that have one
      const notice = (configuredPlugins) => {
        const { wrapper, call } = render();
        const row = mergeInstalledRows(
          [localJira],
          catalogue.installed,
          true,
          configuredPlugins,
        )[0];
        call(PluginsCatalog, 'onInstalledItemClick', row);

        return wrapper.find('[data-automation-id="pluginNotConfiguredNotice"]').hostNodes();
      };

      test('is told it does nothing until one is created', () => {
        expect(notice([]).text()).toBe(
          'Plugin is not configuredThe plugin is installed but does nothing on this instance until an integration is created.',
        );
        expect(notice([]).prop('data-tone')).toBe('warning');
      });

      test('the notice goes once an integration exists', () => {
        expect(notice(['jira'])).toHaveLength(0);
      });

      // Installed. Disabled (27360:14619): the switched-off notice is the only one
      test('a switched-off plugin is not also told it is not configured', () => {
        const { wrapper, call } = render();
        const row = mergeInstalledRows(
          [{ ...localJira, enabled: false }],
          catalogue.installed,
          true,
          [],
        )[0];
        call(PluginsCatalog, 'onInstalledItemClick', row);

        expect(row.configured).toBe(false);
        expect(
          wrapper.find('[data-automation-id="pluginDisabledNotice"]').hostNodes(),
        ).toHaveLength(1);
        expect(
          wrapper.find('[data-automation-id="pluginNotConfiguredNotice"]').hostNodes(),
        ).toHaveLength(0);
      });

      // after the registry's alerts, just above the integrations
      test('comes after the marketplace alerts', () => {
        const { wrapper, call } = render();
        call(
          PluginsCatalog,
          'onInstalledItemClick',
          mergeInstalledRows([localJira], catalogue.installed, true, [])[0],
        );
        const html = wrapper.html();

        expect(html.indexOf('plugin-marketplace-blocks')).toBeGreaterThan(-1);
        expect(html.indexOf('pluginNotConfiguredNotice')).toBeGreaterThan(
          html.indexOf('plugin-marketplace-blocks'),
        );
      });

      // Global integrations not fetched yet, or the fetch failed: the list is missing, not empty,
      // and no plugin is called unconfigured on the strength of it
      test('says nothing while the global integrations are not loaded', () => {
        const notLoaded = { integrations: { projectIntegrations: [] } };
        const { wrapper, call } = render(marketplaceState(), {}, notLoaded);
        const configuredPlugins = wrapper.find(PluginsCatalog).prop('configuredPlugins');
        call(
          PluginsCatalog,
          'onInstalledItemClick',
          mergeInstalledRows([localJira], catalogue.installed, true, configuredPlugins)[0],
        );

        expect(configuredPlugins).toBeNull();
        expect(
          wrapper.find('[data-automation-id="pluginNotConfiguredNotice"]').hostNodes(),
        ).toHaveLength(0);
      });

      test('a loaded empty list still counts as not configured', () => {
        const { wrapper } = render();

        expect(wrapper.find(PluginsCatalog).prop('configuredPlugins')).toEqual([]);
      });

      test('the integrations block uses the page copy', () => {
        const { wrapper, call } = render();
        call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));

        expect(
          wrapper.find(IntegrationInfoContainer).first().prop('describeGlobalIntegrations'),
        ).toBe(true);
      });

      test('the integrations take the whole body column', () => {
        const { wrapper, call } = render();
        call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));

        expect(wrapper.find(IntegrationInfoContainer).first().prop('fullWidth')).toBe(true);
      });
    });

    // Installed. Integrations Empty (26918:4368): alerts, integrations, versions, danger zone,
    // and no Screenshots block on an installed plugin
    test('an installed plugin page has its versions below the integrations', () => {
      const { wrapper, call } = render();

      call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));
      const blocks = wrapper.find(PluginMarketplaceBlocks);
      const instances = wrapper.find('InstancesSection').first();

      expect(blocks.map((block) => block.prop('section'))).toEqual(['alerts', 'versions']);
      expect(blocks.everyWhere((block) => block.prop('showScreenshots') === false)).toBe(true);
      expect(instances.find(PluginMarketplaceBlocks).prop('section')).toBe('versions');
    });

    // One button, one behaviour. The row used to jump straight to the contact link while the
    // plugin page opened the promo modal, so a user who met both had no way to tell which they
    // would get. Kills reinstating window.open on the row.
    test('Discover Premium opens the same promo modal the plugin page opens', () => {
      const open = jest.spyOn(window, 'open').mockImplementation(() => {});
      const { call, of } = render();

      call(
        PluginsCatalog,
        'onRowAction',
        ROW_ACTIONS.DISCOVER_PREMIUM,
        availableRowFrom('plugin-bts-azure'),
      );

      expect(of(SHOW_MODAL)).toHaveLength(1);
      expect(shownModal(of).type).toBe(PremiumPromoModal);
      expect(open).not.toHaveBeenCalled();
      open.mockRestore();
    });

    // contactUrl is the plugin's own purchase CTA, which for a third-party plugin is its
    // vendor's page — an enquiry sent to ReportPortal's sales instead reaches the wrong
    // company. Kills dropping contactUrl in favour of the instance-wide link.
    test("the modal's Contact us goes to the plugin's own contact link", () => {
      const open = jest.spyOn(window, 'open').mockImplementation(() => {});
      const { call, of } = render();
      const row = availableRowFrom('plugin-bts-azure');

      call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.DISCOVER_PREMIUM, row);
      shownModal(of).props.onContactUs();

      expect(row.contactUrl).toBe('https://reportportal.io/contact');
      expect(open).toHaveBeenCalledWith(row.contactUrl, '_blank', 'noopener,noreferrer');
      open.mockRestore();
    });

    // and a plugin that published none still has somewhere to go
    test('without a published contact link the modal falls back to the instance-wide one', () => {
      const open = jest.spyOn(window, 'open').mockImplementation(() => {});
      const { call, of } = render();

      call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.DISCOVER_PREMIUM, {
        ...availableRowFrom('plugin-bts-azure'),
        contactUrl: null,
      });
      shownModal(of).props.onContactUs();

      expect(open).toHaveBeenCalledWith(
        referenceDictionary.rpContactUsPlugins,
        '_blank',
        'noopener,noreferrer',
      );
      open.mockRestore();
    });

    // an unmatched plugin has no registry id, so there is nothing to ask about and nothing to show
    test('a plugin the registry could not be matched to is not asked about', () => {
      const { call, of } = render();

      call(PluginsCatalog, 'onAvailableItemClick', { ...slackRow, registryId: null });

      expect(of(FETCH_MARKETPLACE_PLUGIN_DETAIL)).toHaveLength(0);
    });

    // three different situations that all leave an installed plugin with no registry id, and an
    // operator can act on each of them differently
    describe('an installed plugin with nothing to show', () => {
      // the offline response is the one that carries no marketplace block, so the row it merges
      // into has no registry id: the registry knows nothing of this plugin, or was never asked
      const jiraRow = installedRowFrom(catalogueOffline);
      const openJira = (marketplace, detail) => {
        const { wrapper, call } = render(marketplace, detail);

        call(PluginsCatalog, 'onInstalledItemClick', jiraRow);

        return wrapper;
      };
      const alert = (wrapper, id) => wrapper.find(`[data-automation-id="${id}"]`);

      /**
       * Confirm. Uninstall. Uploaded Manually. The default closing line is simply false here: an
       * id the registry never published has no listing to reinstall from, and telling an admin
       * otherwise is how a plugin gets uninstalled and never comes back.
       */
      test('uninstalling says the way back is the .jar, not the marketplace', () => {
        const wrapper = openJira();
        const note = wrapper.find(IntegrationInfoContainer).first().prop('uninstallNote');

        expect(note).toMatch(/uploading the \.jar/i);
        expect(note).not.toMatch(/from the marketplace at any time/i);
      });

      /**
       * Plugin Detail. State. Uploaded Manually — two signals, one cause. The badge says what the
       * plugin is; the message says what that means for its versions. Neither is a warning: hand
       * installed is a fact about provenance, not a claim about health, which is why the badge is
       * the quiet grey one and deliberately not a trust tier.
       */
      test('it is marked as hand-installed beside its name', () => {
        const wrapper = openJira();
        const badge = wrapper.find('[data-automation-id="uploadedManuallyBadge"]').first();

        expect(badge.text()).toBe('Uploaded Manually');
        expect(badge.prop('tone')).toBe('neutral');
        // beside the heading, not in it: the heading is the plugin's name alone
        expect(wrapper.find(IntegrationInfoContainer).find('h2').text()).toBe('Jira');
      });

      // EPMRPP-124277: bundled with ReportPortal is not uploaded by hand, and a bundled plugin has
      // no registry versions to offer, so neither the badge nor the marketplace blocks apply
      test('a plugin bundled with ReportPortal is not marked hand-installed', () => {
        const { wrapper, call } = render();

        call(PluginsCatalog, 'onInstalledItemClick', { ...jiraRow, pluginType: 'BUILT_IN' });

        expect(wrapper.find('[data-automation-id="uploadedManuallyBadge"]')).toHaveLength(0);
        expect(wrapper.find(PluginMarketplaceBlocks)).toHaveLength(0);
      });

      /**
       * The registry being unreachable leaves the same empty block for an entirely different
       * reason, and calling that plugin hand-installed would be a guess about where it came from.
       */
      test('a plugin the registry could not be asked about is not called hand-installed', () => {
        const rendered = render(
          marketplaceState({ catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADED_OFFLINE }),
        );
        rendered.call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogueOffline));
        rendered.wrapper.update();

        expect(rendered.wrapper.find('[data-automation-id="uploadedManuallyBadge"]')).toHaveLength(
          0,
        );
      });

      // one version is all that is known, and it is still the current one
      test('the versions table shows the single version it knows, and offers nothing', () => {
        const wrapper = openJira();
        const rows = wrapper.find('[data-automation-id="pluginVersionRow"]');

        expect(rows.map((r) => r.prop('data-version'))).toEqual(['1.5.2']);
        expect(wrapper.find('[data-automation-id="installedVersionMarker"]')).not.toHaveLength(0);
        expect(wrapper.find('[data-automation-id="useVersionAction"]')).toHaveLength(0);
      });

      test('an unmatched plugin is described as hand-installed, naming its version', () => {
        const wrapper = openJira();
        const text = alert(wrapper, 'pluginUnmatchedAlert').first().text();

        // described for what it is — hand-installed — rather than for what the registry lacks,
        // and it names the version, which is the fact the sentence exists to deliver: it is the
        // only one that will ever be known here
        expect(text).toMatch(/installed from a \.jar/i);
        expect(text).toContain('1.5.2');
      });

      // the reason is the registry, not the plugin — and the address is not named, because an
      // enterprise may have pointed this instance at a registry of its own (ADR-004)
      test('an offline registry is named as the reason, without the address', () => {
        const wrapper = openJira(
          marketplaceState({ catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADED_OFFLINE }),
        );
        const text = alert(wrapper, 'registryOfflineAlert').first().text();

        // State. Registry Offline (27358:14115): told about this plugin, not the catalogue
        expect(text).toMatch(/^Can't connect to the plugin marketplace/);
        expect(text).not.toContain(catalogue.registry.host);
        expect(alert(wrapper, 'pluginUnmatchedAlert')).toHaveLength(0);
      });

      // the request in flight is some other plugin's: this one was never asked about
      test('an unmatched plugin does not borrow another request’s spinner', () => {
        const wrapper = openJira(marketplaceState(), {
          detailState: MARKETPLACE_CATALOGUE_STATE.LOADING,
        });

        expect(alert(wrapper, 'pluginDetailLoader')).toHaveLength(0);
        expect(alert(wrapper, 'pluginUnmatchedAlert')).not.toHaveLength(0);
      });

      test('a failed catalogue is named as the reason instead', () => {
        const wrapper = openJira(
          marketplaceState({
            catalogueState: MARKETPLACE_CATALOGUE_STATE.FAILED,
            error: 'Network Error',
          }),
        );

        expect(alert(wrapper, 'catalogueUnavailableAlert')).not.toHaveLength(0);
        expect(alert(wrapper, 'pluginUnmatchedAlert')).toHaveLength(0);
      });
    });

    test('installing from the plugin page asks for the version the registry published', () => {
      const { wrapper, call, of } = render();

      call(PluginsCatalog, 'onAvailableItemClick', slackRow);
      wrapper.update();
      wrapper.find('[data-automation-id="installAction"]').first().prop('onClick')();
      confirmation(of).data.onConfirm();

      expect(of(INSTALL_MARKETPLACE_PLUGIN).pop().payload).toEqual({
        registryId: 'plugin-notify-slack',
        version: '2.0.0',
      });
    });
  });

  /**
   * Install, upgrade and rollback are one request — make this version the active one — and every
   * one of them changes what the instance runs. None may travel from a click to a finished
   * download, so each is asked about first, in the app's own confirmation dialog.
   */
  describe('nothing is installed on a bare click', () => {
    const slackRow = availableRowFrom('plugin-notify-slack');
    const jiraRow = installedRowFrom(catalogue);

    const openPluginPage = (rendered) => {
      rendered.call(PluginsCatalog, 'onAvailableItemClick', slackRow);
      rendered.wrapper.update();
      rendered.wrapper.find('[data-automation-id="installAction"]').first().prop('onClick')();
    };

    const openVersions = (rendered) => {
      rendered.call(PluginsCatalog, 'onInstalledItemClick', jiraRow);
      rendered.wrapper.update();
    };

    // the running version's verdict travels from the row to the plugin page; `{}` is a failed
    // registry read and proves nothing
    describe('the running version is outside the range', () => {
      const alertFor = (installedCompatibility) => {
        const rendered = render();
        const row = {
          ...jiraRow,
          installedCompatibility,
        };

        rendered.call(PluginsCatalog, 'onInstalledItemClick', row);
        rendered.wrapper.update();

        return rendered.wrapper.find('[data-automation-id="pluginInstalledIncompatibleAlert"]');
      };

      test('a capped plugin whose running version is refused says so on its page', () => {
        const alert = alertFor({
          compatible: false,
          requires: '>=25.1, <26.0',
          ceiling: '<26.0',
          ceilingReason: 'Breaks the launch view on 26.0',
        });

        expect(alert.exists()).toBe(true);
      });

      test('an empty verdict raises nothing', () => {
        expect(alertFor({}).exists()).toBe(false);
      });

      // the page opens on a copy of the row; an upgrade made from it must not leave the old
      // version's verdict on screen
      test('the page follows the plugin when its version changes under it', () => {
        const verdict = (compatible) => ({
          name: 'jira',
          marketplace: {
            pluginId: 'jira',
            installedCompatibility: { compatible, requires: '>=25.1, <26.0' },
          },
        });
        const stateWith = (installed) => ({
          ...restOfState,
          plugins: {
            marketplace: marketplaceState({ installed }),
            marketplacePluginDetail: {},
            integrations: { globalIntegrations: [], projectIntegrations: [] },
          },
        });
        let current = stateWith([verdict(false)]);
        const store = createStore(() => current);
        const tree = (plugins) => (
          <Provider store={store}>
            <IntlProvider locale="en" onError={() => {}}>
              <InstalledTab filterItems={[BTS_GROUP_TYPE]} plugins={plugins} />
            </IntlProvider>
          </Provider>
        );
        // the wire shape of GET /v1/plugin: the numeric id serialised as `type`, no `id`
        const wireJira = { ...localJira, type: 7 };
        const wrapper = mount(tree([wireJira]));
        const alertExists = () => {
          wrapper.update();

          return wrapper.find('[data-automation-id="pluginInstalledIncompatibleAlert"]').exists();
        };

        act(() => {
          wrapper.find(PluginsCatalog).first().prop('onInstalledItemClick')(
            mergeInstalledRows([wireJira], [verdict(false)])[0],
          );
        });
        expect(alertExists()).toBe(true);

        // upgraded: the local list now carries the new version and the catalogue its verdict
        current = stateWith([verdict(true)]);
        act(() => {
          store.dispatch({ type: 'refresh' });
          wrapper.setProps({
            children: tree([{ ...wireJira, details: { name: 'Jira', version: '1.6.0' } }])
              .props.children,
          });
        });

        expect(alertExists()).toBe(false);
      });

      // the upload answers with the integration type's id, which GET /v1/plugin sends as `type`
      test('an uploaded plugin opens its page once the refetch brings it in', () => {
        const store = createStore(() => ({
          ...restOfState,
          plugins: {
            marketplace: marketplaceState({
              installed: [
                {
                  name: 'jira',
                  marketplace: {
                    pluginId: 'jira',
                    installedCompatibility: { compatible: false, requires: '>=25.1, <26.0' },
                  },
                },
              ],
            }),
            marketplacePluginDetail: {},
            integrations: { globalIntegrations: [], projectIntegrations: [] },
          },
        }));
        const tree = (plugins) => (
          <Provider store={store}>
            <IntlProvider locale="en" onError={() => {}}>
              <InstalledTab filterItems={[BTS_GROUP_TYPE]} plugins={plugins} />
            </IntlProvider>
          </Provider>
        );
        const wrapper = mount(tree([]));

        act(() => {
          wrapper.find('ActionPanel').first().prop('onUploaded')(7);
        });
        act(() => {
          wrapper.setProps({ children: tree([{ ...localJira, type: 7 }]).props.children });
        });
        wrapper.update();

        expect(
          wrapper.find('[data-automation-id="pluginInstalledIncompatibleAlert"]').exists(),
        ).toBe(true);
      });

      // opened while the registry was offline, so the row had no registry id to fetch detail for
      test('the page fetches detail once a catalogue retry matches the plugin', () => {
        const dispatched = [];
        const stateWith = (marketplace) => ({
          ...restOfState,
          plugins: {
            marketplace,
            marketplacePluginDetail: {},
            integrations: { globalIntegrations: [], projectIntegrations: [] },
          },
        });
        let current = stateWith(
          marketplaceState({
            catalogueState: MARKETPLACE_CATALOGUE_STATE.LOADED_OFFLINE,
            installed: catalogueOffline.installed,
          }),
        );
        const store = createStore((state, action) => {
          dispatched.push(action);
          return current;
        });
        const wireJira = { ...localJira, type: 7 };
        const wrapper = mount(
          <Provider store={store}>
            <IntlProvider locale="en" onError={() => {}}>
              <InstalledTab filterItems={[BTS_GROUP_TYPE]} plugins={[wireJira]} />
            </IntlProvider>
          </Provider>,
        );
        const detailFetches = () =>
          dispatched
            .filter(({ type }) => type === FETCH_MARKETPLACE_PLUGIN_DETAIL)
            .map(({ payload }) => payload);

        act(() => {
          wrapper.find(PluginsCatalog).first().prop('onInstalledItemClick')(
            mergeInstalledRows([wireJira], catalogueOffline.installed)[0],
          );
        });
        expect(detailFetches()).toEqual([]);

        current = stateWith(marketplaceState({ installed: catalogue.installed }));
        act(() => {
          store.dispatch({ type: 'refresh' });
        });
        wrapper.update();
        expect(detailFetches()).toEqual(['plugin-bts-jira']);

        // a retry asks for the matched plugin, not the null id the page opened with
        act(() => {
          wrapper.find(PluginMarketplaceBlocks).first().prop('onRetry')();
        });
        expect(detailFetches()).toEqual(['plugin-bts-jira', 'plugin-bts-jira']);
      });
    });

    /**
     * Plugin Detail. State. Update Available — there is no banner in the design. An available
     * upgrade is information rather than a warning, so it earns an action in the header beside the
     * on/off switch, and the versions table opens the newer row to show what is in it.
     */
    describe('the header offers the upgrade', () => {
      const upgradeAction = (rendered) =>
        rendered.wrapper.find('[data-automation-id="upgradeVersionAction"]').first();

      // once the registry publishes the id, the ordinary sentence is true again
      test('a marketplace plugin is told it can be reinstalled whenever', () => {
        const rendered = render();
        openVersions(rendered);

        expect(
          rendered.wrapper.find(IntegrationInfoContainer).first().prop('uninstallNote'),
        ).toMatch(/from the marketplace at any time/i);
      });

      // Plugin Detail. State. Plugin Removed: every version answers 410, so there is no listing
      // to come back to and the marketplace sentence would be false
      test('a plugin the registry removed is told the way back is the .jar', () => {
        const rendered = render();
        rendered.call(PluginsCatalog, 'onInstalledItemClick', {
          ...jiraRow,
          marketplace: {
            ...jiraRow.marketplace,
            // as the contract sends it: `removed` is when, not whether
            removed: {
              removed: '2026-01-05T12:00:00Z',
              removalReason: 'Abandoned',
              removedBy: 'operator',
            },
          },
        });

        const note = rendered.wrapper.find(IntegrationInfoContainer).first().prop('uninstallNote');
        expect(note).toMatch(/uploading the \.jar/i);
        expect(note).not.toMatch(/from the marketplace at any time/i);
      });

      // BA D5: Upgrade only when a newer version that runs here, and is not blocked, exists
      test('the action names the newest compatible version above the installed one', () => {
        const rendered = render(marketplaceState(), jiraDetailWith(upgradable));

        openVersions(rendered);

        expect(upgradeAction(rendered).prop('data-version')).toBe('1.6.0');
      });

      test('pressing it asks before it posts, and posts that version', () => {
        const rendered = render(marketplaceState(), jiraDetailWith(upgradable));
        openVersions(rendered);

        act(() => {
          upgradeAction(rendered).prop('onClick')();
        });
        confirmation(rendered.of).data.onConfirm();

        expect(rendered.of(INSTALL_MARKETPLACE_PLUGIN).pop().payload).toEqual({
          registryId: 'plugin-bts-jira',
          version: '1.6.0',
        });
      });

      // the header and the row are the same action, so leaving a blocked version is one-way from
      // either of them (ADR-008); jira's installed 1.5.2 is the version the fixture records as blocked
      test('leaving a blocked version from the header says the upgrade is one-way', () => {
        const rendered = render(marketplaceState(), jiraDetailWith(upgradable));
        openVersions(rendered);

        act(() => {
          upgradeAction(rendered).prop('onClick')();
        });

        expect(confirmation(rendered.of).data.message).toMatch(/one-way/i);
      });

      /**
       * service-api withholds `updateAvailable` when the newest build does not run on this release,
       * so the button is absent in exactly the cases where pressing it would fail. The page does
       * not need its own rule for that, and must not invent one.
       */
      test.each([
        ['only an incompatible newer version exists', [{ version: '1.6.0', compatible: false }]],
        ['the newer version is undecided', [{ version: '1.6.0' }]],
        ['the newer version is blocked', [{ version: '1.6.0', compatible: true, blocked: true }]],
        ['nothing newer exists', [{ version: '1.5.2', compatible: true }]],
      ])('no action in the header when %s', (_, versions) => {
        const rendered = render(marketplaceState(), jiraDetailWith(versions));
        openVersions(rendered);

        expect(rendered.wrapper.find('[data-automation-id="upgradeVersionAction"]')).toHaveLength(
          0,
        );
      });

      // BA B3: the integration cards are badged with a connection test run on open
      test('the page asks for each integration’s connection to be tested', () => {
        const rendered = render();
        openVersions(rendered);

        expect(
          rendered.wrapper.find(IntegrationInfoContainer).first().prop('checkConnections'),
        ).toBe(true);
      });

      // BA B5
      describe('the documentation footer', () => {
        const href = (rendered, id) =>
          rendered.wrapper.find(`[data-automation-id="${id}"]`).hostNodes().prop('href');

        test("links the managing page, the registry's homepage and the Global section", () => {
          const rendered = render(marketplaceState(), jiraDetailWith(upgradable));
          openVersions(rendered);

          expect(href(rendered, 'managingPluginsDocsLink')).toBe(
            'https://reportportal.io/docs/integrations/ManagePlugins/',
          );
          expect(href(rendered, 'pluginDocsDocsLink')).toBe(pluginDetail.plugin.homepage);
          expect(href(rendered, 'globalIntegrationsDocsLink')).toBe(
            'https://reportportal.io/docs/integrations/bug-tracking/AtlassianJiraServer/#global-jira-server-integration',
          );
        });

        test('without a believable registry answer the map names the plugin page', () => {
          const rendered = render(marketplaceState(), {
            ...jiraDetailWith(upgradable),
            detailState: MARKETPLACE_CATALOGUE_STATE.LOADED_OFFLINE,
          });
          openVersions(rendered);

          expect(href(rendered, 'pluginDocsDocsLink')).toBe(
            'https://reportportal.io/docs/integrations/bug-tracking/AtlassianJiraServer/',
          );
        });
      });

      test.each([
        ['loading', { detailState: MARKETPLACE_CATALOGUE_STATE.LOADING }],
        ['offline', { detailState: MARKETPLACE_CATALOGUE_STATE.LOADED_OFFLINE }],
        ['failed', { detailState: MARKETPLACE_CATALOGUE_STATE.FAILED }],
        ['another plugin’s', { plugin: { ...pluginDetail.plugin, id: 'plugin-bts-other' } }],
        ['a removed plugin’s', { removed: { removed: '2026-01-05T12:00:00Z' } }],
      ])('no action while the version list is %s', (_, overrides) => {
        const rendered = render(marketplaceState(), {
          ...jiraDetailWith(upgradable),
          ...overrides,
        });
        openVersions(rendered);

        expect(rendered.wrapper.find('[data-automation-id="upgradeVersionAction"]')).toHaveLength(
          0,
        );
      });
    });

    /**
     * Plugin Detail. Installed. Disabled (27360:14619). Switching a plugin off is not uninstalling
     * it, and an admin returning to a page full of settings that are not in force has to be told
     * which of the two happened — so the notice names what is kept before what is lost (D-06).
     */
    describe('a plugin somebody switched off', () => {
      const notice = (rendered) =>
        rendered.wrapper.find('[data-automation-id="pluginDisabledNotice"]');

      const openWithEnabled = (rendered, enabled) => {
        rendered.call(PluginsCatalog, 'onInstalledItemClick', { ...jiraRow, enabled });
        rendered.wrapper.update();
      };

      test('the configuration is said to survive before the plugin is said to stop', () => {
        const rendered = render();
        openWithEnabled(rendered, false);

        const text = notice(rendered).first().text();

        expect(text).toContain('Plugin is switched off');
        expect(text.indexOf('configuration below is kept')).toBeLessThan(
          text.indexOf('does nothing on this instance'),
        );
      });

      // nothing is wrong: somebody did this on purpose, and the toggle above undoes it
      test('it is information, not a warning', () => {
        const rendered = render();
        openWithEnabled(rendered, false);

        expect(notice(rendered).first().prop('data-tone')).toBe('info');
      });

      // a plugin with no settings has no configuration below to keep
      test('a plugin with no settings is not told its configuration is kept', () => {
        const rendered = render();
        rendered.call(PluginsCatalog, 'onInstalledItemClick', {
          ...jiraRow,
          enabled: false,
          details: { ...jiraRow.details, metadata: { isIntegrationsAllowed: false } },
        });

        const text = notice(rendered).first().text();

        expect(text).toBe(
          'Plugin is switched offThe plugin does nothing on this instance until it is switched back on.',
        );
      });

      test('a running plugin says nothing about being switched off', () => {
        const rendered = render();
        openWithEnabled(rendered, true);

        expect(notice(rendered)).toHaveLength(0);
      });

      // the SPEC keeps both available on a switched-off plugin: a version can be changed while it
      // is off, and that is often exactly why it was switched off
      test('the versions table is still there', () => {
        const rendered = render();
        openWithEnabled(rendered, false);

        expect(rendered.wrapper.find(PluginMarketplaceBlocks)).not.toHaveLength(0);
      });
    });

    /**
     * Plugin Detail. State. Advisory (27032:9186) and Version Blocked (27032:9205). The detail
     * answer carries the latest version's advisory and block, but the page warns about the version
     * that runs here: 5.7.0 affected and 5.8.0 the fix has to raise the alert while 5.7.0 runs.
     */
    describe('alerts follow the running version, not the latest', () => {
      const runningAdvisory = {
        severity: 'high',
        text: 'Running one leaks',
        attachedAt: '2026-03-12T10:15:30Z',
      };
      const runningBlock = {
        version: '1.5.2',
        blockedAt: '2026-03-12T10:15:30Z',
        reason: 'Revoked key',
      };
      const blocksFor = (rowMarketplace, detail) => {
        const rendered = render(marketplaceState(), detail);
        rendered.call(PluginsCatalog, 'onInstalledItemClick', {
          ...jiraRow,
          marketplace: { ...jiraRow.marketplace, ...rowMarketplace },
        });

        return rendered.wrapper.find(PluginMarketplaceBlocks).first().prop('detail');
      };

      test('an advisory on the running version shows when the latest has none', () => {
        const detail = blocksFor(
          { advisory: runningAdvisory, blocked: runningBlock },
          { ...jiraDetailWith(upgradable), advisory: null, blocked: null },
        );

        expect(detail.advisory).toEqual(runningAdvisory);
        expect(detail.blocked).toEqual(runningBlock);
      });

      test("the latest version's advisory is not shown for a version that does not have it", () => {
        const detail = blocksFor(
          { advisory: null, blocked: null },
          { ...jiraDetailWith(upgradable), advisory: runningAdvisory, blocked: runningBlock },
        );

        expect(detail.advisory).toBeNull();
        expect(detail.blocked).toBeNull();
      });

      // the API can leave the row's fields empty when it could not read them; the running
      // version's own entry in the version list still knows, and the alert must not go missing
      describe("the running version's entry stands in when the row has nothing", () => {
        const withMarkedRunningVersion = [
          { version: '1.7.0', compatible: false },
          { version: '1.6.0', compatible: true },
          {
            version: '1.5.2',
            compatible: true,
            blocked: true,
            blockedAt: runningBlock.blockedAt,
            blockReason: runningBlock.reason,
            advisory: runningAdvisory,
          },
        ];
        const openWith = (rowMarketplace, versions) => {
          const rendered = render(marketplaceState(), {
            ...jiraDetailWith(versions),
            advisory: null,
            blocked: null,
          });
          rendered.call(PluginsCatalog, 'onInstalledItemClick', {
            ...jiraRow,
            marketplace: { ...jiraRow.marketplace, ...rowMarketplace },
          });
          rendered.wrapper.update();

          return rendered.wrapper;
        };

        test('the advisory and the block of the running version are shown', () => {
          const wrapper = openWith({ advisory: null, blocked: null }, withMarkedRunningVersion);
          const detail = wrapper.find(PluginMarketplaceBlocks).first().prop('detail');

          expect(detail.advisory).toEqual(runningAdvisory);
          expect(detail.blocked).toEqual(runningBlock);
          expect(wrapper.find('[data-automation-id="pluginAdvisoryAlert"]').exists()).toBe(true);
          expect(wrapper.find('[data-automation-id="pluginBlockedAlert"]').exists()).toBe(true);
        });

        test('the row still wins when it has its own answer', () => {
          const rowAdvisory = { ...runningAdvisory, severity: 'low', text: 'From the row' };
          const wrapper = openWith(
            { advisory: rowAdvisory, blocked: null },
            withMarkedRunningVersion,
          );
          const detail = wrapper.find(PluginMarketplaceBlocks).first().prop('detail');

          expect(detail.advisory).toEqual(rowAdvisory);
          expect(detail.blocked).toEqual(runningBlock);
        });

        test('a mark on another version is not taken for the running one', () => {
          const otherMarked = [
            { ...withMarkedRunningVersion[2], version: '1.6.0' },
            { version: '1.5.2', compatible: true },
          ];
          const wrapper = openWith({ advisory: null, blocked: null }, otherMarked);
          const detail = wrapper.find(PluginMarketplaceBlocks).first().prop('detail');

          expect(detail.advisory).toBeNull();
          expect(detail.blocked).toBeNull();
        });

        // the row comes out of the catalogue's own merge of GET /v1/plugin and the catalogue
        // answer, and the page is opened by clicking it, not by a row built in the test
        test('a row merged by the catalogue with empty fields still raises both alerts', () => {
          const [catalogueJira] = catalogue.installed.filter(({ name }) => name === 'jira');
          const emptyRow = {
            ...catalogueJira,
            marketplace: {
              ...catalogueJira.marketplace,
              advisory: null,
              blocked: null,
              installedCompatibility: null,
            },
          };
          const store = createStore(() => ({
            ...restOfState,
            plugins: {
              marketplace: marketplaceState({ installed: [emptyRow] }),
              marketplacePluginDetail: {
                ...jiraDetailWith(withMarkedRunningVersion),
                advisory: null,
                blocked: null,
              },
              integrations: { globalIntegrations: [], projectIntegrations: [] },
            },
          }));
          const wrapper = mount(
            <Provider store={store}>
              <IntlProvider locale="en" onError={() => {}}>
                <InstalledTab
                  filterItems={[BTS_GROUP_TYPE]}
                  plugins={[{ ...localJira, type: 7 }]}
                />
              </IntlProvider>
            </Provider>,
          );

          act(() => {
            wrapper.find('[data-automation-id="pluginRow"]').hostNodes().first().simulate('click');
          });
          wrapper.update();

          expect(wrapper.find('[data-automation-id="pluginAdvisoryAlert"]').exists()).toBe(true);
          expect(wrapper.find('[data-automation-id="pluginBlockedAlert"]').exists()).toBe(true);
        });
      });
    });

    /**
     * Plugin Detail. Installed. Premium (27706:18118). Manage License sits left of the toggle and
     * it is a *route*, not a state: always offered, claiming nothing about the licence. Under
     * ADR-011 the key is checked at artifact download and nowhere else, so the instance never
     * learns whether the one it holds still works — which is also why no licence-expiry state
     * exists anywhere in this design, and why this must not become one.
     */
    describe('a premium plugin points at where its licence lives', () => {
      const manageLicence = (rendered) =>
        rendered.wrapper.find('[data-automation-id="manageLicenceAction"]');

      // stated rather than taken from the fixture: the access axis is the whole subject here, so
      // leaving it to a shared row would make this pass for the wrong reason
      const openWithAccess = (rendered, access) => {
        rendered.call(PluginsCatalog, 'onInstalledItemClick', {
          ...jiraRow,
          marketplace: { ...jiraRow.marketplace, access },
        });
        rendered.wrapper.update();
      };
      const openPremium = (rendered) => openWithAccess(rendered, 'premium');

      // Installed. Premium (27706:18118): Manage License sits left of the switch
      test('the action sits left of the switch', () => {
        const rendered = render();
        openPremium(rendered);
        const container = rendered.wrapper.find(IntegrationInfoContainer).first();

        expect(container.prop('asideActions')).toBe(true);
        expect(
          rendered.wrapper
            .find('[data-automation-id="infoSectionActions"]')
            .hostNodes()
            .childAt(0)
            .find('[data-automation-id="manageLicenceAction"]')
            .hostNodes(),
        ).toHaveLength(1);
      });

      // Installed. Premium (27706:18118): the seal and the pill by the name, not in a body row
      test('the trust mark and the Premium pill sit by the name', () => {
        const rendered = render();
        openPremium(rendered);
        const titleRow = rendered.wrapper
          .find('[data-automation-id="infoSectionTitleRow"]')
          .hostNodes();

        expect(titleRow.find('[data-automation-id="pluginTrustMark"]').hostNodes()).toHaveLength(
          1,
        );
        expect(titleRow.find('[data-automation-id="pluginBadge"]').hostNodes().text()).toBe(
          'Premium',
        );
        expect(rendered.wrapper.find(PluginMarketplaceBlocks).first().prop('showTier')).toBe(
          false,
        );
      });

      test('the action is offered on a premium plugin', () => {
        const rendered = render();
        openPremium(rendered);

        expect(manageLicence(rendered).first().text()).toBe('Manage License');
      });

      // Premium changes what a plugin costs, not what it does, so every other plugin is left alone
      test('a plugin nobody pays for is not offered it', () => {
        const rendered = render();
        openWithAccess(rendered, 'public');

        expect(manageLicence(rendered)).toHaveLength(0);
      });

      // it navigates; the plugin page does not administer licences
      test('pressing it goes to the settings tab and opens no dialog', () => {
        const rendered = render();
        openPremium(rendered);

        act(() => {
          manageLicence(rendered).first().prop('onClick')();
        });

        expect(rendered.of(SHOW_MODAL)).toHaveLength(0);
        // Server Settings → Features, section Premium Features. Not a Marketplace tab: that was
        // the candidate the requirements call rejected, and the tab built from it is gone.
        expect(rendered.of(SERVER_SETTINGS_TAB_PAGE).pop().payload).toEqual({
          settingsTab: 'features',
        });
      });

      // both actions live left of the toggle, and a premium plugin with an update shows both
      test('it stands beside the upgrade rather than replacing it', () => {
        const rendered = render(marketplaceState(), jiraDetailWith(upgradable));
        openPremium(rendered);

        expect(manageLicence(rendered)).not.toHaveLength(0);
        expect(
          rendered.wrapper.find('[data-automation-id="upgradeVersionAction"]'),
        ).not.toHaveLength(0);
      });
    });

    // Install. Confirm. From Row and Install. Confirm. From Header are the same dialog, and it
    // names the plugin rather than leaving the reader to remember which row they clicked.
    test.each([
      [
        'a catalogue row',
        (rendered) => rendered.call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.INSTALL, slackRow),
      ],
      ['the plugin page header', openPluginPage],
    ])('installing from %s asks first', (_, install) => {
      const rendered = render();

      install(rendered);

      const { id, data } = confirmation(rendered.of);
      expect(id).toBe('confirmationModal');
      expect(data.title).toBe('Install Plugin');
      expect(data.message).toContain('Slack');
      expect(data.message).toContain('will be downloaded from the marketplace');
      expect(data.confirmText).toBe('Install');
      expect(data.cancelText).toBe('Cancel');
    });

    // the dialog posts nothing by existing: only its confirm button does, so a user who closes it
    // has installed nothing
    test.each([
      [
        'a catalogue row',
        (rendered) => rendered.call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.INSTALL, slackRow),
      ],
      ['the plugin page header', openPluginPage],
      [
        'an update',
        (rendered) => rendered.call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.UPDATE, jiraRow),
      ],
      [
        'a version from the list',
        (rendered) => {
          openVersions(rendered);
          rendered.call(PluginMarketplaceBlocks, 'onUseVersion', '1.4.0');
        },
      ],
    ])('cancelling the dialog opened from %s installs nothing', (_, start) => {
      const rendered = render();

      start(rendered);
      // opening it dispatches nothing yet — the claim under test is what CANCELLING does, so the
      // dialog is actually dismissed rather than merely left alone
      expect(rendered.of(INSTALL_MARKETPLACE_PLUGIN)).toHaveLength(0);

      const { onCancel, cancelText } = confirmation(rendered.of).data;

      expect(cancelText).toBeTruthy();
      onCancel?.();

      expect(rendered.of(INSTALL_MARKETPLACE_PLUGIN)).toHaveLength(0);
    });

    test('confirming an install from a catalogue row posts the published version', () => {
      const { call, of } = render();

      call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.INSTALL, slackRow);
      confirmation(of).data.onConfirm();

      expect(of(INSTALL_MARKETPLACE_PLUGIN).pop().payload).toEqual({
        registryId: 'plugin-notify-slack',
        version: '2.0.0',
      });
    });

    // Versions. Upgrade. Confirm — the version on offer is stated, because the row's button says
    // only "Update" and an admin cannot otherwise see what they are moving to
    test('an update is confirmed as an upgrade to the version on offer', () => {
      const { call, of } = render();

      call(PluginsCatalog, 'onRowAction', ROW_ACTIONS.UPDATE, jiraRow);

      const { data } = confirmation(of);
      expect(data.title).toBe('Upgrade Version');
      expect(data.message).toContain('Jira');
      expect(data.message).toContain('will be upgraded to');
      expect(data.message).toContain('1.6.0');
      expect(data.confirmText).toBe('Upgrade');

      data.onConfirm();

      expect(of(INSTALL_MARKETPLACE_PLUGIN).pop().payload).toEqual({
        registryId: 'plugin-bts-jira',
        version: '1.6.0',
      });
    });

    /**
     * Versions. Downgrade. Confirm. The version list offers every version that is neither running
     * nor blocked, so the same control walks the instance forwards and backwards — and which of
     * the two it is doing is exactly what the dialog exists to say.
     */
    describe('a version chosen from the list', () => {
      const useVersion = (version) => {
        const rendered = render();

        openVersions(rendered);
        rendered.call(PluginMarketplaceBlocks, 'onUseVersion', version);

        return rendered;
      };

      test('older than the running one is a downgrade', () => {
        const { of } = useVersion('1.4.0');

        const { data } = confirmation(of);
        expect(data.title).toBe('Downgrade Version');
        expect(data.message).toContain('will be downgraded to');
        expect(data.message).toContain('1.4.0');
        expect(data.confirmText).toBe('Downgrade');
      });

      test('newer than the running one is an upgrade', () => {
        const { of } = useVersion('1.6.0');

        const { data } = confirmation(of);
        expect(data.title).toBe('Upgrade Version');
        expect(data.message).toContain('will be upgraded to');
        expect(data.confirmText).toBe('Upgrade');
      });

      // 1.10.0 is newer than 1.9.0; compared as text it is older, and the dialog would tell an
      // admin they were rolling back while the instance moved forward
      test('is compared as a version, not as a string', () => {
        const { of } = useVersion('1.10.0');

        expect(confirmation(of).data.title).toBe('Upgrade Version');
      });

      // the dialog and the versions table now ask one comparator, so a version the old semver
      // coercion truncated to three segments — and then called a downgrade, because the truncation
      // made it equal to the running one — reads as the step forward it is
      /**
       * ADR-008. The instance keeps one .jar and the registry answers 403 for a blocked version,
       * so leaving one is the single version change that cannot be undone. The dialog is the last
       * place an admin can stop; afterwards there is nowhere left to say it.
       */
      test('leaving a blocked version says the upgrade is one-way', () => {
        const { of } = useVersion('1.6.0');

        // jira's installed 1.5.2 is the version the fixture records as blocked
        expect(confirmation(of).data.message).toMatch(/one-way/i);
        expect(confirmation(of).data.message).toMatch(/cannot be installed again/i);
      });

      test('a fourth segment is part of the version, not noise past it', () => {
        const { of } = useVersion('1.5.2.1');

        expect(confirmation(of).data.title).toBe('Upgrade Version');
      });

      test('confirming posts that version', () => {
        const { of } = useVersion('1.4.0');

        confirmation(of).data.onConfirm();

        expect(of(INSTALL_MARKETPLACE_PLUGIN).pop().payload).toEqual({
          registryId: 'plugin-bts-jira',
          version: '1.4.0',
        });
      });

      // both dialogs warn that the running version is replaced, so neither is wrong about the
      // consequence — but claiming an upgrade nobody established would be
      test('is a downgrade when the running version is not known', () => {
        const rendered = render();

        rendered.call(PluginsCatalog, 'onInstalledItemClick', {
          ...jiraRow,
          details: { name: 'Jira' },
        });
        rendered.wrapper.update();
        rendered.call(PluginMarketplaceBlocks, 'onUseVersion', '1.6.0');

        expect(confirmation(rendered.of).data.title).toBe('Downgrade Version');
      });
    });
  });

  // BA D3: a plugin bundled with ReportPortal has no Uninstall button and no tooltip, only text
  test('a core plugin explains why it cannot be uninstalled, with no button', () => {
    const rendered = render();
    rendered.call(PluginsCatalog, 'onInstalledItemClick', {
      ...installedRowFrom(catalogueOffline),
      name: 'email',
      details: { name: 'Email Server', version: '5.7.0' },
    });
    const { wrapper } = rendered;

    expect(wrapper.find(BigButton)).toHaveLength(0);
    expect(wrapper.find('[data-automation-id="uninstallPluginNote"]').hostNodes().text()).toMatch(
      /part of the ReportPortal core and cannot be uninstalled/,
    );
    expect(wrapper.find('[title*="cannot be uninstalled"]')).toHaveLength(0);
  });

  // BA D8: a plugin may bring its own disable message; the universal one is the fallback
  describe('the disable dialog', () => {
    const askToDisable = (morePluginsState) => {
      const rendered = render(marketplaceState(), {}, morePluginsState);
      rendered.call(PluginsCatalog, 'onInstalledItemClick', installedRowFrom(catalogue));
      act(() => {
        rendered.wrapper.find(IntegrationInfoContainer).first().prop('showToggleConfirmationModal')(
          true,
          'jira',
          () => {},
          'Project Settings',
          'jira',
        );
      });

      return confirmation(rendered.of).data.message;
    };

    test("uses the plugin's own message when its manifest supplies one", () => {
      const message = askToDisable({
        uiExtensions: {
          extensionManifests: [
            { pluginName: 'jira', overrides: { disablePluginPopupContent: 'Jira stops posting.' } },
          ],
        },
      });

      expect(message).toBe('Jira stops posting.');
    });

    // Confirm. Disable. Default (27749:13341)
    test('falls back to the universal message', () => {
      expect(askToDisable({ uiExtensions: { extensionManifests: [] } })).toBe(
        '<b>jira</b> will stop working on this instance. Anything it provides — integrations,'
          + ' notifications, sign-in — stops until it is switched back on. Nothing is deleted.',
      );
    });
  });

  /**
   * Confirm. Uninstall. Default (27640:17515), Uninstall. Uploaded Manually (27675:18075),
   * Disable. Default (27749:13341) and Enable. Default (27749:13360): the kit's dialog, so the
   * title keeps the case it is drawn in, with red only for the actions that take something away.
   */
  describe('the confirm dialogs, as drawn', () => {
    const openJira = (row = installedRowFrom(catalogue)) => {
      const rendered = render();
      rendered.call(PluginsCatalog, 'onInstalledItemClick', row);

      return rendered;
    };
    const container = (rendered) => rendered.wrapper.find(IntegrationInfoContainer).first();
    const asked = (rendered) => {
      const modal = shownModal(rendered.of);

      expect(modal.type).toBe(PluginConfirmModal);
      return modal.props.data;
    };
    const askToggle = (enabled) => {
      const rendered = openJira();
      act(() => {
        container(rendered).prop('showToggleConfirmationModal')(enabled, 'Slack', () => {});
      });

      return asked(rendered);
    };
    const askUninstall = (row) => {
      const rendered = openJira(row);
      const onConfirm = jest.fn();
      act(() => {
        container(rendered).prop('confirmUninstall')(onConfirm);
      });

      return { data: asked(rendered), onConfirm };
    };

    test('Disable Plugin, in red', () => {
      const data = askToggle(true);

      expect(data.title).toBe('Disable Plugin');
      expect(data.danger).toBe(true);
      expect(data.confirmText).toBe('Disable');
      expect(data.cancelText).toBe('Cancel');
    });

    test('Enable Plugin, in the ordinary primary', () => {
      const data = askToggle(false);

      expect(data.title).toBe('Enable Plugin');
      expect(data.danger).toBeFalsy();
      expect(data.confirmText).toBe('Enable');
      expect(data.message).toBe(
        '<b>Slack</b> will start working on this instance. Anything already configured for it'
          + ' takes effect immediately.',
      );
    });

    test('confirming the toggle runs it', () => {
      const rendered = openJira();
      const toggle = jest.fn();
      act(() => {
        container(rendered).prop('showToggleConfirmationModal')(false, 'Slack', toggle);
      });

      asked(rendered).onConfirm();

      expect(toggle).toHaveBeenCalledTimes(1);
    });

    test('Uninstall Plugin, in red, ending with the way back', () => {
      const row = installedRowFrom(catalogue);
      const { data, onConfirm } = askUninstall(row);

      expect(data.title).toBe('Uninstall Plugin');
      expect(data.danger).toBe(true);
      expect(data.confirmText).toBe('Uninstall');
      expect(data.message).toBe(
        `<b>${getDisplayName(row)}</b> will be removed from this instance. Access and`
          + ' authorizations granted through it are revoked. You can install it again from the'
          + ' marketplace at any time.',
      );

      data.onConfirm();
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });

    test('a plugin uploaded by hand is told the .jar is the way back', () => {
      const { data } = askUninstall(installedRowFrom(catalogueOffline));

      expect(data.message).toMatch(
        / are revoked\. It isn't in the marketplace — reinstalling it means uploading the \.jar again\.$/,
      );
    });
  });

  // the plugin page reads the description in the same order as its catalogue row
  describe('the description on an installed plugin page', () => {
    const pluginText = 'Posts and links issues, as the plugin itself puts it.';
    const rowWith =
      (local) =>
      (response, description = pluginText) =>
        mergeInstalledRows(
          [{ ...local, details: { ...local.details, description } }],
          response.installed,
        )[0];
    const jiraWith = rowWith(localJira);
    // ReportPortal has no text of its own for Zephyr, so the plugin's and the registry's decide
    const zephyrWith = rowWith({
      ...localJira,
      name: 'zephyr',
      details: { name: 'Zephyr', version: '3.1.0' },
    });
    const openDescription = (row) => {
      const { wrapper, call } = render();

      call(PluginsCatalog, 'onInstalledItemClick', row);

      return wrapper.find(IntegrationInfoContainer).find('div.info-section p.description');
    };

    // EPMRPP-124323
    test("is the plugin's own even when the registry describes the plugin", () => {
      const row = zephyrWith(catalogue);

      expect(row.marketplace.description).toBeTruthy();
      expect(openDescription(row).text()).toBe(pluginText);
    });

    test("is the registry's when the plugin has none of its own", () => {
      const row = zephyrWith(catalogue, null);

      expect(openDescription(row).text()).toBe(row.marketplace.description);
    });

    // GET /plugin calls it `jira`; ReportPortal's translated text is keyed by the registry id
    test("is ReportPortal's own for Jira, ahead of the plugin's and the registry's", () => {
      const row = jiraWith(catalogue);

      expect(openDescription(row).text()).toMatch(/^The integration provides an exchange/);
    });

    test("is the plugin's own when the registry has nothing to say about it", () => {
      const row = jiraWith(catalogueOffline);

      expect(row.marketplace).toBeNull();
      expect(openDescription(row).text()).toBe(pluginText);
    });

    test("shows the plugin's own text as text, never as markup", () => {
      const description = openDescription(
        jiraWith(
          catalogueOffline,
          'Jira <img src="x" onerror="alert(1)"><script>alert(2)</script>issues',
        ),
      );

      expect(description.text()).toBe('Jira issues');
      expect(description.find('img')).toHaveLength(0);
      expect(description.find('script')).toHaveLength(0);
    });
  });
});
