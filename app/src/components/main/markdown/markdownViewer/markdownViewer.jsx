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
import SyntaxHighlighter from 'react-syntax-highlighter/dist/cjs/light';
import atomOneLight from 'react-syntax-highlighter/dist/cjs/styles/hljs/atom-one-light';
import { sanitizeUserHtml } from 'common/utils/sanitizeUserHtml';
import { SingletonMarkdownObject } from '../singletonMarkdownObject';
import { MODE_DEFAULT } from '../constants';
import styles from './markdownViewer.scss';
import {
  highlightAstGenerator,
  MAX_HIGHLIGHTED_LENGTH,
  resolveHighlightLanguage,
} from './codeHighlight';

const cx = classNames.bind(styles);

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
    this.easyMDE = SingletonMarkdownObject.getInstance();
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
          {Parser(sanitizeUserHtml(this.easyMDE.markdown(value || '')).trim(), {
            replace: highlightCodeBlock,
          })}
        </div>
      </div>
    );
  }
}
