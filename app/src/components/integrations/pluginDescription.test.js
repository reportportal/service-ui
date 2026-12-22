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

import { JIRA } from 'common/constants/pluginNames';
import { PLUGIN_DESCRIPTIONS_MAP } from './messages';
import { getInstalledPluginDescription, pluginDescriptionToText } from './pluginDescription';

const REGISTRY_TEXT = 'Described by the registry.';
const PLUGIN_TEXT = 'Described by the plugin itself.';

// Order agreed with BA: ReportPortal's translated text, then the plugin's own, then the registry's
describe('getInstalledPluginDescription', () => {
  test("ReportPortal's translated text comes first, ahead of the plugin's and the registry's", () => {
    expect(PLUGIN_DESCRIPTIONS_MAP[JIRA]).toBeTruthy();
    expect(
      getInstalledPluginDescription({
        name: 'jira',
        marketplace: { pluginId: JIRA, description: REGISTRY_TEXT },
        details: { description: PLUGIN_TEXT },
      }),
    ).toBe(PLUGIN_DESCRIPTIONS_MAP[JIRA]);
  });

  // a plugin uploaded by hand has no registry half, so its own name is the only key
  test("ReportPortal's text is found by the plugin's name when there is no registry id", () => {
    expect(
      getInstalledPluginDescription({
        name: JIRA,
        marketplace: null,
        details: { description: PLUGIN_TEXT },
      }),
    ).toBe(PLUGIN_DESCRIPTIONS_MAP[JIRA]);
  });

  test("the plugin's own text comes before the registry's", () => {
    expect(
      getInstalledPluginDescription({
        name: 'plugin-custom',
        marketplace: { description: REGISTRY_TEXT },
        details: { description: PLUGIN_TEXT },
      }),
    ).toBe(PLUGIN_TEXT);
  });

  test("ReportPortal's text is used when the plugin says nothing about itself", () => {
    const jira = { name: JIRA, marketplace: { description: REGISTRY_TEXT } };

    expect(getInstalledPluginDescription(jira)).toBe(PLUGIN_DESCRIPTIONS_MAP[JIRA]);
    expect(getInstalledPluginDescription({ ...jira, details: {} })).toBe(
      PLUGIN_DESCRIPTIONS_MAP[JIRA],
    );
  });

  // a description that is only markup has no text to show
  test("a markup-only plugin description falls through to the registry's", () => {
    expect(
      getInstalledPluginDescription({
        name: 'plugin-custom',
        marketplace: { description: REGISTRY_TEXT },
        details: { description: '<br/>' },
      }),
    ).toBe(REGISTRY_TEXT);
  });

  test("the registry's text is what is left for the rest", () => {
    expect(
      getInstalledPluginDescription({
        name: 'plugin-custom',
        marketplace: { description: REGISTRY_TEXT },
        details: { description: null },
      }),
    ).toBe(REGISTRY_TEXT);
  });

  test("the plugin's own text is used when the registry has none", () => {
    const plugin = { name: 'plugin-custom', details: { description: PLUGIN_TEXT } };

    // no block at all: offline, untrusted, or a plugin the registry does not know
    expect(getInstalledPluginDescription({ ...plugin, marketplace: null })).toBe(PLUGIN_TEXT);
    expect(getInstalledPluginDescription(plugin)).toBe(PLUGIN_TEXT);
    // a block without a description, such as a removed plugin's tombstone
    expect(getInstalledPluginDescription({ ...plugin, marketplace: {} })).toBe(PLUGIN_TEXT);
  });

  test("the plugin's own text is given as plain text", () => {
    expect(
      getInstalledPluginDescription({
        name: 'plugin-custom',
        marketplace: { description: REGISTRY_TEXT },
        details: { description: 'Posts <b>issues</b><img src="x" onerror="alert(1)">' },
      }),
    ).toBe('Posts issues');
  });

  test('a plugin described nowhere has an empty description', () => {
    expect(getInstalledPluginDescription({ name: 'plugin-custom' })).toBe('');
    expect(getInstalledPluginDescription({ name: 'plugin-custom', details: {} })).toBe('');
    expect(getInstalledPluginDescription({})).toBe('');
  });
});

describe('pluginDescriptionToText', () => {
  test('plain text passes through unchanged', () => {
    expect(pluginDescriptionToText(PLUGIN_TEXT)).toBe(PLUGIN_TEXT);
  });

  test('tags are reduced to their text, and nothing in them is kept', () => {
    expect(
      pluginDescriptionToText(
        'Hello <img src="x" onerror="alert(1)"><script>alert(2)</script><style>p{}</style>world',
      ),
    ).toBe('Hello world');
    expect(pluginDescriptionToText('See <a href="javascript:alert(1)">the docs</a>.')).toBe(
      'See the docs.',
    );
  });

  test('line breaks become spaces, so words are not glued together', () => {
    expect(pluginDescriptionToText('First line<br>second<br/>third<BR />fourth')).toBe(
      'First line second third fourth',
    );
  });

  test('paragraphs and list items are kept apart by a space', () => {
    expect(
      pluginDescriptionToText('<p>First.</p><p>Second.</p><ul><li>One</li><li>Two</li></ul>'),
    ).toBe('First. Second. One Two');
  });

  test('a ">" inside a quoted attribute does not cut the tag', () => {
    expect(pluginDescriptionToText('<p title="x>y">First.</p><p>Second.</p>')).toBe(
      'First. Second.',
    );
  });

  test('a long description full of unclosed tags is reduced quickly', () => {
    const description = '<p '.repeat(20000);
    const start = Date.now();
    pluginDescriptionToText(description);
    expect(Date.now() - start).toBeLessThan(2000);
  });

  test('entities are decoded once, not shown as markup', () => {
    expect(pluginDescriptionToText('Tom &amp; Jerry &lt;script&gt;')).toBe('Tom & Jerry <script>');
  });

  test('a missing description is an empty string', () => {
    expect(pluginDescriptionToText(undefined)).toBe('');
    expect(pluginDescriptionToText(null)).toBe('');
    expect(pluginDescriptionToText('')).toBe('');
  });
});
