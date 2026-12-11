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

import DOMPurify from 'dompurify';

const USER_CONTENT_FORBIDDEN_TAGS = [
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'option',
  'fieldset',
  'legend',
  'iframe',
  'object',
  'embed',
];

// position and z-index would let user content cover the page with its own markup, a fake
// sign-in form for example.
const UNSAFE_CSS_PROPERTIES = new Set(['position', 'z-index']);

// The browser's own CSS parser splits the CSS, so a CSS escape (posit\69 on) or a comment cannot
// hide a property from the check. The names are decoded once more for parsers that keep escapes.
const decodeCssName = (name) =>
  name
    .replace(/\/\*[\s\S]*?(?:\*\/|$)/g, '')
    .replace(/\\([0-9a-f]{1,6})[ \t\n\r\f]?/gi, (_, hex) => {
      const codePoint = parseInt(hex, 16);
      return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : '�';
    })
    .replace(/\\(.)/g, '$1')
    .trim()
    .toLowerCase();

const removeUnsafeDeclarations = (style) => {
  for (let index = style.length - 1; index >= 0; index -= 1) {
    const name = style[index];

    if (UNSAFE_CSS_PROPERTIES.has(decodeCssName(name))) {
      style.removeProperty(name);
    }
  }
};

const IMPORT_RULE = 3;

// Walks style rules, nested rules and grouping rules (@media, @supports, ...). An @import rule is
// removed: the stylesheet it loads cannot be checked.
const removeUnsafeRules = (container) => {
  for (let index = container.cssRules.length - 1; index >= 0; index -= 1) {
    const rule = container.cssRules[index];

    if (rule.type === IMPORT_RULE) {
      container.deleteRule(index);
    } else {
      if (rule.style) {
        removeUnsafeDeclarations(rule.style);
      }
      if (rule.cssRules) {
        removeUnsafeRules(rule);
      }
    }
  }
};

// A document that is never shown: CSS is parsed there and nothing from it is applied or loaded.
let cssDocument = null;
const getCssDocument = () => {
  cssDocument = cssDocument || document.implementation.createHTMLDocument('');
  return cssDocument;
};

const sanitizeStyleAttributeValue = (value) => {
  const element = getCssDocument().createElement('div');
  element.style.cssText = value;
  removeUnsafeDeclarations(element.style);

  return element.style.cssText;
};

// The parsed CSS is written back as text inside <style>. A "<" decoded from an escape, for example
// content: "<\/style>", would end the style element there, so it is written as the CSS escape \3c.
// A "<" that is already escaped (\<) is replaced together with its backslash: both mean "<".
const escapeStyleText = (css) =>
  css.replace(/(\\*)<(?=[/!?a-z])/gi, (_, backslashes) =>
    backslashes.length % 2 ? `${backslashes.slice(1)}\\3c ` : `${backslashes}\\3c `,
  );

const serializeStyleSheet = (sheet) => {
  removeUnsafeRules(sheet);

  return escapeStyleText(Array.from(sheet.cssRules, (rule) => rule.cssText).join('\n'));
};

// A constructed style sheet is not attached to any document and ignores @import.
const createDetachedStyleSheet = (css) => {
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return sheet;
  } catch {
    return null;
  }
};

const sanitizeStyleSheetText = (css) => {
  const detachedSheet = createDetachedStyleSheet(css);

  if (detachedSheet) {
    return serializeStyleSheet(detachedSheet);
  }

  const ownerDocument = getCssDocument();
  const style = ownerDocument.createElement('style');
  style.textContent = css;
  ownerDocument.head.appendChild(style);

  try {
    // without a parsed sheet the block is dropped rather than kept unchecked
    return style.sheet ? serializeStyleSheet(style.sheet) : '';
  } finally {
    style.remove();
  }
};

const purifier = DOMPurify(window);

purifier.addHook('uponSanitizeElement', (node, data) => {
  if (data.tagName === 'style') {
    node.textContent = sanitizeStyleSheetText(node.textContent || '');
  }
});

purifier.addHook('uponSanitizeAttribute', (_node, data) => {
  if (data.attrName !== 'style') {
    return;
  }

  const sanitizedStyle = sanitizeStyleAttributeValue(data.attrValue);

  if (!sanitizedStyle) {
    data.keepAttr = false;
    return;
  }

  data.attrValue = sanitizedStyle;
});

// <style> blocks are parsed together with the rest of the HTML, as the browser does: a variant of
// the end tag (</style >) cannot end the block early and smuggle markup past the sanitiser.
// FORCE_BODY keeps a <style> block at the start of the content.
export const sanitizeUserHtml = (html, config = {}) => {
  if (!html) {
    return '';
  }

  return purifier.sanitize(html, {
    FORBID_TAGS: USER_CONTENT_FORBIDDEN_TAGS,
    FORCE_BODY: true,
    ...config,
  });
};
