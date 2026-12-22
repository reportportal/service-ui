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
import classNames from 'classnames/bind';
import { sanitizeUserHtml } from 'common/utils/sanitizeUserHtml';
import { marked } from 'marked';
import { MODE_DEFAULT } from '../constants';
import styles from './markdownViewer.scss';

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
    openRawHtmlTags.push(tagName);
    return tag;
  }
  const openIndex = openRawHtmlTags.lastIndexOf(tagName);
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

// Per call options: the shared marked defaults used by the editor and the plugin registry stay as
// they are. Line breaks as EasyMDE renders them.
const MARKED_OPTIONS = { breaks: true, renderer: userContentRenderer };

const parseUserMarkdown = (value) => {
  openRawHtmlTags = [];
  return marked.parse(value || '', MARKED_OPTIONS);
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
          {Parser(sanitizeUserHtml(parseUserMarkdown(value)).trim())}
        </div>
      </div>
    );
  }
}
