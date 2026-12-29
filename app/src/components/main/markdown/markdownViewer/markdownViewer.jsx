/*
 * Copyright 2019 EPAM Systems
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

import React, { Component } from 'react';
import Parser from 'html-react-parser';
import PropTypes from 'prop-types';
import { defaultMemoize } from 'reselect';
import classNames from 'classnames/bind';
import SyntaxHighlighter from 'react-syntax-highlighter/dist/cjs/light';
import atomOneLight from 'react-syntax-highlighter/dist/cjs/styles/hljs/atom-one-light';
import { sanitizeUserHtml } from 'common/utils/sanitizeUserHtml';
import { marked } from 'marked';
import { MODE_DEFAULT } from '../constants';
import styles from './markdownViewer.scss';
import {
  highlightAstGenerator,
  MAX_HIGHLIGHTED_LENGTH,
  resolveHighlightLanguage,
} from './codeHighlight';

const cx = classNames.bind(styles);

// Raw HTML in user text is shown as text: test output often has tags (Selenium messages, XML,
// "expected: <true>", "Foo.<init>") that would be lost or would change the page. Markdown itself
// is not affected. A few tags without attributes are kept for formatting.
// Whole tags (quoted attribute values included) and comments, so a tag name inside an attribute
// or a comment is not taken as a tag.
const RAW_HTML_TAG = /(<!--[\s\S]*?-->|<\/?[a-z][^\s/>]*(?:[^>"']|"[^"]*"|'[^']*')*>)/i;
const ALLOWED_RAW_HTML_TAG = /^<(\/?)(br|details|summary|kbd|sub|sup)\s*\/?>$/i;
const escapeRawHtml = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Tags kept open in the document. A closing tag is kept only for a kept opening tag, so the
// closing tag of an opening tag shown as text is shown as text too.
let openRawHtmlTags = [];
// Opening tags are counted in document order. An opening tag that is not closed in the document
// would take the rest of it (a key frame around the rest of the line), so it is shown as text.
let openingRawHtmlTagCount = 0;
let unclosedRawHtmlTags = new Set();

const renderRawHtmlTag = (tag) => {
  const [, closing, name] = tag.match(ALLOWED_RAW_HTML_TAG) || [];
  const tagName = name?.toLowerCase();
  if (!tagName) {
    return escapeRawHtml(tag);
  }
  if (tagName === 'br') {
    return tag;
  }
  if (!closing) {
    const index = openingRawHtmlTagCount;
    openingRawHtmlTagCount += 1;
    if (unclosedRawHtmlTags.has(index)) {
      return escapeRawHtml(tag);
    }
    openRawHtmlTags.push({ tagName, index });
    return tag;
  }
  const openIndex = openRawHtmlTags.map((openTag) => openTag.tagName).lastIndexOf(tagName);
  if (openIndex === -1) {
    return escapeRawHtml(tag);
  }
  openRawHtmlTags.splice(openIndex, 1);
  return tag;
};

const renderRawHtmlAsText = (html) =>
  html
    .split(RAW_HTML_TAG)
    .map((part, index) => (index % 2 ? renderRawHtmlTag(part) : escapeRawHtml(part)))
    .join('');

const userContentRenderer = new marked.Renderer();
userContentRenderer.html = renderRawHtmlAsText;
// Task list items (- [ ], - [x]) get a box character: a checkbox input would be removed by the sanitizer
userContentRenderer.checkbox = (checked) => (checked ? '\u2611 ' : '\u2610 ');
// the box replaces the list bullet
userContentRenderer.listitem = (text, task) =>
  task ? `<li style="list-style-type: none">${text}</li>\n` : `<li>${text}</li>\n`;

// marked treats the text after an inline <pre>, <code>, <kbd> or <script> tag as raw and does not
// escape it. The tag itself is shown as text (or is a kept <kbd>), so the text after it is escaped
// like any other text.
const userContentTokenizer = new marked.Tokenizer();
const parentTagTokenizer = userContentTokenizer.tag;
userContentTokenizer.tag = function tag(src) {
  const token = parentTagTokenizer.call(this, src);
  if (token) {
    this.lexer.state.inRawBlock = false;
    token.inRawBlock = false;
  }
  return token;
};

// A link found in plain text ends before a quote or an angle bracket: they cannot be in a URL, and
// in "<a href="https://example.com">link</a>" shown as text the link is the address only.
const NOT_URL_CHARACTER = /["<>]/;
const parentUrlTokenizer = userContentTokenizer.url;
userContentTokenizer.url = function url(src, mangle) {
  const end = src.search(NOT_URL_CHARACTER);
  return parentUrlTokenizer.call(this, end > 0 ? src.slice(0, end) : src, mangle);
};

// Per call options: the shared marked defaults used by the editor and the plugin registry stay as
// they are. Line breaks as EasyMDE renders them.
const MARKED_OPTIONS = {
  breaks: true,
  renderer: userContentRenderer,
  tokenizer: userContentTokenizer,
};

const renderUserMarkdown = (value, unclosedTags) => {
  openRawHtmlTags = [];
  openingRawHtmlTagCount = 0;
  unclosedRawHtmlTags = unclosedTags;
  return marked.parse(value || '', MARKED_OPTIONS);
};

// The first pass finds the kept opening tags that are never closed, the second one shows them as text
const parseUserMarkdown = (value) => {
  const html = renderUserMarkdown(value, new Set());
  if (!openRawHtmlTags.length) {
    return html;
  }
  return renderUserMarkdown(value, new Set(openRawHtmlTags.map((openTag) => openTag.index)));
};

const LANGUAGE_CLASS_PREFIX = 'language-';
// "error" is not a language: the log page styles these blocks itself
const NOT_HIGHLIGHTED_LANGUAGES = ['error'];
// the block keeps the look of other code blocks, only the tokens get colors
const CODE_BLOCK_STYLE = { padding: 0, margin: 0, background: 'none' };
const CODE_STYLE = { color: atomOneLight.hljs.color };

const isWhitespaceText = (node) => node.type === 'text' && !node.data.trim();

const getCodeLanguage = (codeNode) => {
  const languageClass = (codeNode.attribs?.class || '')
    .split(' ')
    .find((className) => className.startsWith(LANGUAGE_CLASS_PREFIX));
  const language = languageClass?.slice(LANGUAGE_CLASS_PREFIX.length).toLowerCase();

  return language && !NOT_HIGHLIGHTED_LANGUAGES.includes(language)
    ? resolveHighlightLanguage(language)
    : null;
};

// A fenced block with a language (```java) comes out as <pre><code class="language-java">.
// Only plain text code is highlighted, a block with markup inside stays as it is.
const highlightCodeBlock = (domNode) => {
  if (domNode.type !== 'tag' || domNode.name !== 'pre') {
    return undefined;
  }
  const children = domNode.children.filter((node) => !isWhitespaceText(node));
  const [codeNode] = children;
  if (children.length !== 1 || codeNode.type !== 'tag' || codeNode.name !== 'code') {
    return undefined;
  }
  if (!codeNode.children.every((node) => node.type === 'text')) {
    return undefined;
  }
  const language = getCodeLanguage(codeNode);
  if (!language) {
    return undefined;
  }
  const code = codeNode.children
    .map((node) => node.data)
    .join('')
    .replace(/\n$/, '');
  if (code.length > MAX_HIGHLIGHTED_LENGTH) {
    return undefined;
  }

  return (
    <SyntaxHighlighter
      language={language}
      astGenerator={highlightAstGenerator}
      style={atomOneLight}
      customStyle={CODE_BLOCK_STYLE}
      wrapLongLines
      codeTagProps={{ className: `${LANGUAGE_CLASS_PREFIX}${language}`, style: CODE_STYLE }}
    >
      {code}
    </SyntaxHighlighter>
  );
};

export class MarkdownViewer extends Component {
  static propTypes = {
    value: PropTypes.string,
    mode: PropTypes.string,
    onResize: PropTypes.func,
    className: PropTypes.string,
  };

  static defaultProps = {
    value: '',
    mode: MODE_DEFAULT,
    onResize: () => {},
    className: '',
  };

  constructor(props) {
    super(props);
    this.container = React.createRef();
  }

  componentDidMount() {
    this.updateElements();
  }

  componentDidUpdate(prevProps) {
    if (this.props.value !== prevProps.value || this.props.onResize !== prevProps.onResize) {
      this.updateElements();
    }
  }

  // The value is parsed, sanitised and highlighted again only when it changes. The same elements are
  // returned otherwise, so React skips them too.
  getContent = defaultMemoize((value) =>
    Parser(sanitizeUserHtml(parseUserMarkdown(value)).trim(), { replace: highlightCodeBlock }),
  );

  updateElements = () => {
    if (!this.container.current) {
      return;
    }
    if (this.props.onResize) {
      this.container.current.querySelectorAll('img').forEach((elem) => {
        const img = elem;
        img.onload = () => {
          this.props.onResize();
        };
      });
    }
    this.container.current.querySelectorAll('a').forEach((elem) => {
      elem.setAttribute('target', '_blank');
      elem.setAttribute('rel', 'noreferrer noopener');
    });
  };

  render() {
    const { value, mode } = this.props;

    return (
      <div className={cx('viewer-wrapper')}>
        <div
          ref={this.container}
          className={cx('markdown-viewer', { [`mode-${mode}`]: mode }, this.props.className)}
        >
          {this.getContent(value)}
        </div>
      </div>
    );
  }
}
