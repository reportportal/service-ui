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

import catalogue from 'controllers/plugins/__fixtures__/catalogue.json';
import { PLUGIN_TIERS, PLUGIN_TRUST_TIERS } from 'common/constants/pluginTiers';
import {
  PLUGIN_TYPE_BUILTIN,
  PLUGIN_TYPE_EXTENSION,
  PLUGIN_TYPE_REMOTE,
} from 'controllers/plugins/uiExtensions/constants';
import {
  getRowIncompatibility,
  getRowState,
  isBuiltInPlugin,
  mergeInstalledRows,
  ROW_STATES,
  toAvailableRow,
  toInstalledRow,
} from './utils';

const availableEntry = (id) => catalogue.available.find((entry) => entry.id === id);
const slack = availableEntry('plugin-notify-slack');
const azure = availableEntry('plugin-bts-azure');
const jira = catalogue.installed.find((row) => row.name === 'jira');

describe('where an installed plugin came from', () => {
  // the registry answered and has no entry for this plugin
  const unmatched = undefined;

  test('a plugin the registry does not know was uploaded by hand', () => {
    expect(toInstalledRow({ name: 'custom', pluginType: 'EXTENSION' }, unmatched).handInstalled).toBe(
      true,
    );
  });

  // EPMRPP-124277: Email Server is bundled with ReportPortal, so it is missing from the registry
  // too, and that absence does not mean anybody uploaded it
  test('a plugin bundled with ReportPortal is never called hand-installed', () => {
    const email = { name: 'email', pluginType: PLUGIN_TYPE_BUILTIN };

    expect(toInstalledRow(email, unmatched).handInstalled).toBe(false);
  });

  test('the bundled type is the one service-api sends', () => {
    expect(PLUGIN_TYPE_BUILTIN).toBe('BUILT_IN');
    expect(isBuiltInPlugin({ pluginType: 'BUILT_IN' })).toBe(true);
    expect(isBuiltInPlugin({ pluginType: 'EXTENSION' })).toBe(false);
    expect(isBuiltInPlugin({ pluginType: 'REMOTE' })).toBe(false);
    expect(isBuiltInPlugin(undefined)).toBe(false);
  });
});

describe('whether an installed plugin is configured', () => {
  const stateOf = (plugin, configuredPlugins = []) =>
    getRowState(mergeInstalledRows([{ enabled: true, ...plugin }], [], true, configuredPlugins)[0]);

  test('a plugin that takes integrations and has none is not configured', () => {
    expect(stateOf({ name: 'jira', pluginType: PLUGIN_TYPE_EXTENSION })).toBe(
      ROW_STATES.NOT_CONFIGURED,
    );
    expect(stateOf({ name: 'email', pluginType: PLUGIN_TYPE_BUILTIN })).toBe(
      ROW_STATES.NOT_CONFIGURED,
    );
  });

  test('a plugin with an integration set up says nothing', () => {
    expect(stateOf({ name: 'jira', pluginType: PLUGIN_TYPE_EXTENSION }, ['jira'])).toBeNull();
  });

  // EPMRPP-124278: a plugin that declares no integrations has nothing to configure on this page
  test('a plugin whose manifest allows no integrations is never called unconfigured', () => {
    const notificationPlugin = {
      name: 'slack',
      pluginType: PLUGIN_TYPE_EXTENSION,
      details: { metadata: { isIntegrationsAllowed: false } },
    };

    expect(stateOf(notificationPlugin)).toBeNull();
    expect(mergeInstalledRows([notificationPlugin], [], true, [])[0].configured).toBeUndefined();
  });

  test('a remote plugin takes no integrations, so it is never called unconfigured', () => {
    expect(stateOf({ name: 'remote-extension', pluginType: PLUGIN_TYPE_REMOTE })).toBeNull();
  });

  test('an unknown list of configured plugins still claims nothing', () => {
    expect(stateOf({ name: 'jira', pluginType: PLUGIN_TYPE_EXTENSION }, null)).toBeNull();
  });
});

describe('the two axes the registry publishes', () => {
  // The wire carries `tier` (who wrote it) and `access` (what it costs), and the row used to
  // fold both into one field, so a partner's premium plugin could only be one of the two.
  test('a row states trust and access separately', () => {
    const row = toAvailableRow({ ...azure, tier: PLUGIN_TRUST_TIERS.PARTNER });

    expect(row.trust).toBe(PLUGIN_TRUST_TIERS.PARTNER);
    expect(row.tier).toBe(PLUGIN_TIERS.PREMIUM);
  });

  test('the access axis still reads free or premium, as everything downstream expects', () => {
    expect(toAvailableRow(slack).tier).toBe(PLUGIN_TIERS.FREE);
    expect(toAvailableRow(azure).tier).toBe(PLUGIN_TIERS.PREMIUM);
  });

  test('an available row takes its trust from the catalogue entry', () => {
    expect(toAvailableRow(slack).trust).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
  });

  // `community` is not a registry value, and whether it should become one is the designer's
  // question, not this mapping's: an unknown tier is no tier rather than a guessed one.
  test('a trust value this UI has no mark for is carried as none at all', () => {
    expect(toAvailableRow({ ...slack, tier: 'community' }).trust).toBeNull();
    expect(toAvailableRow({ ...slack, tier: undefined }).trust).toBeNull();
  });

  test('an installed row takes its trust from the marketplace block', () => {
    expect(toInstalledRow({ name: jira.name }, jira).trust).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
  });

  // trust is registry-sourced like every other marketplace signal, so it goes with the block
  test('an installed row whose block cannot be believed claims no trust', () => {
    expect(toInstalledRow({ name: jira.name }, jira, false).trust).toBeNull();
    expect(toInstalledRow({ name: jira.name }, undefined).trust).toBeNull();
  });

  // EPMRPP-124322: the design gives Email Server the official seal, and gives none to a plugin
  // uploaded by hand
  test('a plugin bundled with ReportPortal is official, with or without the registry', () => {
    const email = { name: 'email', pluginType: PLUGIN_TYPE_BUILTIN };

    expect(toInstalledRow(email, undefined).trust).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
    // offline: nothing could be asked, but the instance itself says the plugin is bundled
    expect(toInstalledRow(email, undefined, false).trust).toBe(PLUGIN_TRUST_TIERS.OFFICIAL);
  });

  test('a plugin uploaded by hand claims no trust', () => {
    const grafana = { name: 'grafana', pluginType: 'EXTENSION' };
    const row = toInstalledRow(grafana, undefined);

    expect(row.handInstalled).toBe(true);
    expect(row.trust).toBeNull();
  });
});

describe('what an installed row says about the version it runs', () => {
  const find = (name) => catalogue.installed.find((row) => row.name === name);
  const rowOf = (name) => toInstalledRow({ name, details: { version: find(name).version } }, find(name));

  test('the capped version is a running refusal carrying the operator’s reason', () => {
    expect(getRowIncompatibility(rowOf('zephyr'))).toEqual({
      running: true,
      version: '3.1.0',
      requires: '>=25.1, <26.0',
      reason: 'Breaks the launch view on 26.0',
    });
  });

  // the registry set a ceiling but could not say whether this release is inside it: no verdict
  // arrives, and an unknown verdict must not read as "does not run here"
  test('a ceiling with no verdict says nothing', () => {
    const row = rowOf('xray');

    expect(row.installedCompatibility).toMatchObject({ ceiling: '<26.0' });
    expect(row.installedCompatibility.compatible).toBeUndefined();
    expect(getRowIncompatibility(row)).toBeNull();
  });

  test('a withheld update is still the update sentence when the running version is fine', () => {
    expect(getRowIncompatibility(rowOf('sauce-labs'))).toMatchObject({ newer: true, version: '5.0.0' });
  });

  describe('an older update offered in place of the withheld newest', () => {
    const sauce = find('sauce-labs');
    const withUpdate = (updateAvailable) =>
      toInstalledRow(
        { name: 'sauce-labs', details: { version: sauce.version } },
        { ...sauce, marketplace: { ...sauce.marketplace, updateAvailable } },
      );

    test('is carried beside the withheld version', () => {
      expect(getRowIncompatibility(withUpdate({ version: '4.5.0' }))).toMatchObject({
        newer: true,
        version: '5.0.0',
        update: '4.5.0',
      });
    });

    test('is absent when none is offered', () => {
      expect(getRowIncompatibility(rowOf('sauce-labs')).update).toBeNull();
    });

    test('is not repeated when it is the newest itself', () => {
      expect(getRowIncompatibility(withUpdate({ version: '5.0.0' })).update).toBeNull();
    });
  });

  test('a running refusal outranks a withheld update', () => {
    const row = toInstalledRow(
      { name: 'x', details: { version: '1.0.0' } },
      {
        marketplace: {
          latestVersion: '2.0.0',
          compatible: false,
          requires: '>=27',
          installedCompatibility: { compatible: false, requires: '<26' },
        },
      },
    );

    expect(getRowIncompatibility(row)).toMatchObject({ running: true, reason: null });
  });

  test('an unknown verdict, `{}`, or a current plugin says nothing', () => {
    expect(getRowIncompatibility(rowOf('jira'))).toBeNull();
    const unknown = toInstalledRow(
      { name: 'x', details: { version: '1.0.0' } },
      { marketplace: { installedCompatibility: {} } },
    );
    expect(getRowIncompatibility(unknown)).toBeNull();
  });

  test('an installed row that is out of range with nothing newer is no longer guessed at', () => {
    const row = toInstalledRow(
      { name: 'x', details: { version: '2.0.0' } },
      { marketplace: { latestVersion: '2.0.0', compatible: false, requires: '>=27' } },
    );

    expect(getRowIncompatibility(row)).toBeNull();
  });

  test('a row without a believable block carries no verdict', () => {
    expect(toInstalledRow({ name: 'zephyr' }, find('zephyr'), false).installedCompatibility).toBeNull();
  });
});
