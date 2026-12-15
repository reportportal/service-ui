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

import Parser from 'html-react-parser';
import { sanitizeUserHtml } from './sanitizeUserHtml';

// Browsers parse <style> in a document that is not shown (checked in Chrome); jsdom creates no
// style sheet there, so the tests parse the CSS in the jsdom document, which loads nothing.
jest.spyOn(document.implementation, 'createHTMLDocument').mockImplementation(() => document);

const XSS_PAYLOAD =
  '"><style>#phish{position:fixed;top:0;left:0;width:100%;height:100%;background:white;z-index:9999}</style><div id=phish><form onsubmit="alert(1)"><input name=user><button>Login</button></form></div>';

// Markup that the sanitiser must never let through.
const DANGEROUS_TAIL =
  '<img src="x" onerror="alert(1)"><iframe srcdoc="<script>alert(2)</script>"></iframe><form action="https://example.com/"><input type="password"><button>Sign in</button></form><a href="javascript:alert(3)">x</a>';

const toDom = (html) => {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
};

const expectNoDangerousMarkup = (sanitized) => {
  // the chart tooltip inserts the HTML as a string, the markdown viewer parses it into React
  const dom = toDom(sanitized);
  expect(dom.querySelector('iframe, form, input, button, [onerror], [srcdoc]')).toBeNull();
  expect(sanitized).not.toMatch(/javascript:|onerror|srcdoc|<iframe|<form|<input/i);
  expect(Parser(sanitized)).toBeTruthy();
};

const styleTexts = (sanitized) =>
  Array.from(toDom(sanitized).querySelectorAll('style'), (style) => style.textContent);

describe('sanitizeUserHtml', () => {
  test('should keep common HTML markup', () => {
    const html = '<div class="note"><p><strong>bold</strong> and <em>italic</em></p></div>';

    expect(sanitizeUserHtml(html)).toBe(
      '<div class="note"><p><strong>bold</strong> and <em>italic</em></p></div>',
    );
  });

  test('should return an empty string for empty input', () => {
    expect(sanitizeUserHtml('')).toBe('');
    expect(sanitizeUserHtml(null)).toBe('');
    expect(sanitizeUserHtml(undefined)).toBe('');
  });

  test('should remove form elements', () => {
    const html = '<p>text</p><form><input><button>Login</button></form>';
    const sanitized = sanitizeUserHtml(html);

    expect(sanitized).not.toContain('<form');
    expect(sanitized).not.toContain('<input');
    expect(sanitized).not.toContain('<button');
    expect(sanitized).toContain('<p>text</p>');
  });

  test('should remove overlay markup from reported payload', () => {
    const sanitized = sanitizeUserHtml(XSS_PAYLOAD);

    expect(sanitized).not.toContain('<form');
    expect(sanitized).not.toContain('<button');
    expect(sanitized).not.toMatch(/position\s*:/i);
    expect(sanitized).not.toMatch(/z-index/i);
  });

  test('should keep style tags and strip only position and z-index inside them', () => {
    const html = '<style>p { color: red; position: fixed; z-index: 10; margin: 0; }</style>';
    const [css] = styleTexts(sanitizeUserHtml(html));

    expect(css).toMatch(/color:\s*red/);
    expect(css).toMatch(/margin:\s*0/);
    expect(css).not.toMatch(/position\s*:/i);
    expect(css).not.toMatch(/z-index\s*:/i);
  });

  test('should strip position and z-index from inline styles', () => {
    const html = '<div style="color:red;position:fixed;z-index:9999">text</div>';

    expect(toDom(sanitizeUserHtml(html)).querySelector('div').getAttribute('style')).toMatch(
      /^color:\s*red;?$/,
    );
  });

  test.each([
    ['trailing space', '</style >'],
    ['tab', '</style\t>'],
    ['new line', '</style\n>'],
    ['slash', '</style/>'],
    ['upper case', '</STYLE>'],
  ])('a style end tag variant (%s) does not let markup past the sanitiser', (_name, endTag) => {
    const sanitized = sanitizeUserHtml(
      `ok<style>p{color:red}${endTag}${DANGEROUS_TAIL}</style>${DANGEROUS_TAIL}`,
    );

    expectNoDangerousMarkup(sanitized);
    expect(styleTexts(sanitized)[0]).toMatch(/color:\s*red/);
  });

  test('a style tag inside an attribute value does not let markup past the sanitiser', () => {
    expectNoDangerousMarkup(sanitizeUserHtml(`<p title="<style>">t</p>${DANGEROUS_TAIL}`));
  });

  test('a "<" decoded from a CSS escape cannot end the style block', () => {
    const sanitized = sanitizeUserHtml(
      '<style>q::after{content:"\\3c/style>\\3cimg src=x onerror=alert(1)>"}</style>',
    );

    expect(sanitized).not.toMatch(/<\/style[\s\S]*<\/style>/i);
    expect(toDom(sanitized).querySelector('img')).toBeNull();
    expect(styleTexts(sanitized)).toHaveLength(1);
  });

  test('an escaped "<" in a selector keeps its meaning', () => {
    const [css] = styleTexts(sanitizeUserHtml('<style>.\\<foo{color:red}</style>'));

    expect(css).toContain('.\\3c foo');
    expect(css).not.toContain('\\\\');
  });

  test.each([
    ['CSS escapes in a style block', '<style>.x{posit\\69 on:fixed;z-ind\\65x:9;color:red}</style>'],
    ['a style block inside @media', '<style>@media screen{.x{position:fixed;color:red}}</style>'],
    ['CSS escapes in a style attribute', '<p style="posit\\69 on:fixed;z-ind\\65x:9;color:red">'],
  ])('position and z-index are removed when written with %s', (_name, html) => {
    const sanitized = sanitizeUserHtml(html);
    const dom = toDom(sanitized);
    const css = [...styleTexts(sanitized), dom.querySelector('p')?.getAttribute('style') || ''].join(
      ' ',
    );

    expect(css).toMatch(/color:\s*red/);
    expect(css).not.toMatch(/posit|z-ind/i);
  });

  test('an @import rule is removed, the stylesheet it loads cannot be checked', () => {
    const [css] = styleTexts(
      sanitizeUserHtml('<style>@import url(https://example.com/a.css);p{color:red}</style>'),
    );

    expect(css).not.toMatch(/@import|example\.com/);
    expect(css).toMatch(/color:\s*red/);
  });

  test('keeps rich HTML: style blocks, svg, video, flex layout, classes, ids and anchors', () => {
    const sanitized = sanitizeUserHtml(
      '<style>.box{display:flex;gap:4px}</style>' +
        '<div class="box" id="results" style="display:flex;color:blue">' +
        '<svg width="10" height="10"><circle r="4"></circle></svg>' +
        '<video src="https://example.com/v.mp4" controls></video>' +
        '<a href="#results">results</a></div>',
    );
    const dom = toDom(sanitized);

    expect(styleTexts(sanitized)[0]).toMatch(/\.box\s*\{[^}]*display:\s*flex/);
    expect(dom.querySelector('div.box#results').getAttribute('style')).toMatch(/display:\s*flex/);
    expect(dom.querySelector('svg circle')).not.toBeNull();
    expect(dom.querySelector('video[controls]')).not.toBeNull();
    expect(dom.querySelector('a').getAttribute('href')).toBe('#results');
  });
});
