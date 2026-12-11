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

const LINE_BREAK = /<br\s*\/?>/gi;
// Block boundaries: without a space the text of adjacent paragraphs or list items would join.
const BLOCK_BOUNDARY = /<\/?(p|div|li|ul|ol|h[1-6]|blockquote|pre|tr|td|th|table)\b[^>]*>/gi;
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
  const doc = new DOMParser().parseFromString(
    description.replace(LINE_BREAK, ' ').replace(BLOCK_BOUNDARY, ' '),
    'text/html',
  );
  doc.querySelectorAll('script, style').forEach((node) => node.remove());

  return (doc.body.textContent || '').replace(WHITESPACE, ' ').trim();
};

interface InstalledPlugin {
  name?: string;
  details?: { description?: string | null } | null;
  marketplace?: { description?: string | null } | null;
}

/**
 * What an installed plugin is described as, in one order for every marketplace screen:
 * ReportPortal's own translated text, then the registry's, then the text the plugin carries.
 *
 * <p>The registry comes before the plugin's own text so a plugin reads the same installed as it
 * did on offer; the plugin's text is what is left for a plugin the registry does not know — one
 * bundled with ReportPortal or uploaded by hand — or for any plugin while the registry is out of
 * reach. `marketplace` is expected to be null whenever the registry's half cannot be trusted.
 */
export const getInstalledPluginDescription = ({
  name,
  details,
  marketplace,
}: InstalledPlugin): ReactNode =>
  (name && PLUGIN_DESCRIPTIONS_MAP[name]) ||
  marketplace?.description ||
  pluginDescriptionToText(details?.description);
