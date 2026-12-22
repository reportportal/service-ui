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

import type { ReactNode } from 'react';
import { PLUGIN_DESCRIPTIONS_MAP } from './messages';

// Line breaks and block boundaries: without a space the text of adjacent paragraphs or list
// items would join. They are found in the parsed document, not by matching the raw markup.
const SPACED_ELEMENTS =
  'br, p, div, li, ul, ol, h1, h2, h3, h4, h5, h6, blockquote, pre, tr, td, th, table';
const WHITESPACE = /\s+/g;

/**
 * The description a plugin supplies about itself, as plain text.
 *
 * <p>The text comes from the plugin's own jar, so it is not ours to render as markup: it used to
 * be parsed into elements, which let a plugin put an `<img onerror>` on every screen that lists
 * it. Whatever simple markup a description carries (a link, a line break) is reduced to its text
 * here. The document DOMParser builds is inert — nothing in it loads or runs — and the result is
 * only ever rendered as a text node.
 */
export const pluginDescriptionToText = (description?: string | null): string => {
  if (!description) {
    return '';
  }
  const doc = new DOMParser().parseFromString(description, 'text/html');
  doc.querySelectorAll('script, style').forEach((node) => node.remove());
  doc.body.querySelectorAll(SPACED_ELEMENTS).forEach((element) => {
    element.before(' ');
    element.after(' ');
  });

  return (doc.body.textContent || '').replace(WHITESPACE, ' ').trim();
};

interface InstalledPlugin {
  name?: string;
  details?: { description?: string | null } | null;
  marketplace?: { pluginId?: string | null; description?: string | null } | null;
}

/**
 * What an installed plugin is described as, in one order for every marketplace screen:
 * ReportPortal's own translated text, then the text the plugin carries, then the registry's.
 *
 * <p>ReportPortal's text comes first because it is translated. The plugin's own text comes before
 * the registry's: an admin can upload a plugin by hand, and then the jar is what actually runs,
 * while the registry describes whatever version it offers now. `marketplace` is expected to be
 * null whenever the registry's half cannot be trusted.
 *
 * <p>ReportPortal's text is keyed by registry id. An installed row carries the jar's own name, which
 * can differ (`jira` against `plugin-bts-jira`), so the registry id is tried first.
 */
export const getInstalledPluginDescription = ({
  name,
  details,
  marketplace,
}: InstalledPlugin): ReactNode =>
  (marketplace?.pluginId && PLUGIN_DESCRIPTIONS_MAP[marketplace.pluginId]) ||
  (name && PLUGIN_DESCRIPTIONS_MAP[name]) ||
  pluginDescriptionToText(details?.description) ||
  marketplace?.description ||
  '';
