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

import { mount } from 'enzyme';
import atomOneLight from 'react-syntax-highlighter/dist/cjs/styles/hljs/atom-one-light';
import lowlight from 'lowlight/lib/core';
import { MarkdownViewer } from './markdownViewer';
import { MAX_HIGHLIGHTED_LENGTH } from './codeHighlight';

const boldMock = '**bold**';
const italicMock = '*italic*';
const strikethroughMock = '~~strikethrough~~';
const unorderedListMock = [
  '* Generic list item',
  '* Generic list item',
  '* Generic list item',
].join('\n');
const orderedListMock = [
  '1. Numbered list item',
  '2. Numbered list item',
  '3. Numbered list item',
].join('\n');
const linkMock = '[Report portal](http://reportportal.io/)';
const quoteMock = '> This is a quote.';
const codeMock = '`var example = "hello!";`';

describe('MarkdownViewer', () => {
  test('bold elements are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={boldMock} />);
    expect(wrapper.contains(<strong>bold</strong>)).toBeTruthy();
  });
  test('italic elements are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={italicMock} />);
    expect(wrapper.contains(<em>italic</em>)).toBeTruthy();
  });
  test('strikethrough elements are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={strikethroughMock} />);
    expect(wrapper.contains(<del>strikethrough</del>)).toBeTruthy();
  });
  test('unordered lists are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={unorderedListMock} />);
    expect(
      wrapper
        .find('.markdown-viewer')
        .children()
        .filterWhere((n) => typeof n.type() === 'string'),
    ).toHaveLength(1);
    expect(
      wrapper
        .find('.markdown-viewer')
        .childAt(0)
        .filterWhere((n) => typeof n.type() === 'string')
        .type(),
    ).toEqual('ul');
    expect(
      wrapper
        .find('.markdown-viewer ul')
        .children()
        .filterWhere((n) => typeof n.type() === 'string'),
    ).toHaveLength(3);

    const firstLi = wrapper
      .find('.markdown-viewer ul')
      .children()
      .filterWhere((n) => typeof n.type() === 'string')
      .at(0);
    expect(firstLi.type()).toEqual('li');
    expect(firstLi.contains('Generic list item')).toBeTruthy();
  });
  test('ordered lists are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={orderedListMock} />);
    expect(
      wrapper
        .find('.markdown-viewer')
        .children()
        .filterWhere((n) => typeof n.type() === 'string'),
    ).toHaveLength(1);
    expect(
      wrapper
        .find('.markdown-viewer')
        .filterWhere((n) => typeof n.type() === 'string')
        .childAt(0)
        .type(),
    ).toEqual('ol');
    expect(
      wrapper
        .find('.markdown-viewer ol')
        .children()
        .filterWhere((n) => typeof n.type() === 'string'),
    ).toHaveLength(3);

    const firstLi = wrapper
      .find('.markdown-viewer ol')
      .children()
      .filterWhere((n) => typeof n.type() === 'string')
      .at(0);
    expect(firstLi.type()).toEqual('li');
    expect(firstLi.contains('Numbered list item')).toBeTruthy();
  });
  test('links are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={linkMock} />);
    const linkElement = wrapper.find('.markdown-viewer a');
    expect(linkElement).toHaveLength(1);
    expect(linkElement.props().href).toBe('http://reportportal.io/');
  });
  test('quote elements are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={quoteMock} />);
    expect(wrapper.find('.markdown-viewer blockquote')).toHaveLength(1);
    const quote = wrapper
      .find('.markdown-viewer blockquote')
      .children()
      .filterWhere((n) => typeof n.type() === 'string')
      .at(0);
    expect(quote.type()).toEqual('p');
    expect(quote.contains('This is a quote.')).toBeTruthy();
  });
  test('codeMock elements are rendering correctly', () => {
    const wrapper = mount(<MarkdownViewer value={codeMock} />);
    const codeElement = wrapper.find('.markdown-viewer code');
    expect(codeElement).toHaveLength(1);
    expect(codeElement.contains('var example = "hello!";')).toBeTruthy();
  });
  test('HTML elements in code blocks are rendering as a text', () => {
    const code = '`<span>test code</span>`';
    const wrapper = mount(<MarkdownViewer value={code} />);
    const codeElement = wrapper.find('.markdown-viewer code');
    expect(codeElement).toHaveLength(1);
    expect(codeElement.contains('<span>test code</span>')).toBeTruthy();
  });
  test('raw HTML with unsafe overlay markup is not rendered', () => {
    const xssPayload =
      '"><style>#phish{position:fixed;top:0;left:0;width:100%;height:100%}</style><div id=phish><form><button>Login</button></form></div>';
    const wrapper = mount(<MarkdownViewer value={xssPayload} />);
    const container = wrapper.instance().container.current;

    expect(wrapper.find('form')).toHaveLength(0);
    expect(wrapper.find('button')).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/position:fixed/i);
  });
  test('fenced code block with a language is highlighted', () => {
    const code = ['```java', 'public class Foo {', '  String s = "text";', '}', '```'].join('\n');
    const wrapper = mount(<MarkdownViewer value={code} />);
    const codeElement = wrapper.find('.markdown-viewer pre code.language-java');

    expect(codeElement).toHaveLength(1);
    expect(codeElement.text()).toBe('public class Foo {\n  String s = "text";\n}');
    const keyword = codeElement.find('span').filterWhere((node) => node.text() === 'public');
    const string = codeElement.find('span').filterWhere((node) => node.text() === '"text"');
    expect(keyword.prop('style')).toEqual(atomOneLight['hljs-keyword']);
    expect(string.prop('style')).toEqual(atomOneLight['hljs-string']);
  });
  test('fenced code block without a language is not highlighted', () => {
    const wrapper = mount(
      <MarkdownViewer value={['```', 'public class Foo {}', '```'].join('\n')} />,
    );
    const codeElement = wrapper.find('.markdown-viewer pre code');

    expect(codeElement).toHaveLength(1);
    expect(codeElement.find('span')).toHaveLength(0);
    expect(codeElement.text()).toBe('public class Foo {}\n');
  });
  test('error code block keeps its own look', () => {
    const wrapper = mount(
      <MarkdownViewer value={['```error', 'java.lang.Exception: boom', '```'].join('\n')} />,
    );
    const codeElement = wrapper.find('.markdown-viewer pre code.language-error');

    expect(codeElement).toHaveLength(1);
    expect(codeElement.find('span')).toHaveLength(0);
  });
  test('HTML in a highlighted code block is shown as text', () => {
    const code = ['```html', '<img src="x" onerror="alert(1)">', '```'].join('\n');
    const wrapper = mount(<MarkdownViewer value={code} />);
    const container = wrapper.instance().container.current;

    expect(container.querySelector('img')).toBeNull();
    expect(wrapper.find('.markdown-viewer pre code').text()).toBe(
      '<img src="x" onerror="alert(1)">',
    );
  });
  describe('code block languages', () => {
    let highlightSpy;
    let highlightAutoSpy;

    beforeEach(() => {
      highlightSpy = jest.spyOn(lowlight, 'highlight');
      highlightAutoSpy = jest.spyOn(lowlight, 'highlightAuto');
    });
    afterEach(() => {
      jest.restoreAllMocks();
    });

    test('language alias is highlighted with its grammar', () => {
      const code = ['```js', 'const value = "alias";', '```'].join('\n');
      const wrapper = mount(<MarkdownViewer value={code} />);
      const codeElement = wrapper.find('.markdown-viewer pre code.language-javascript');
      const keyword = codeElement.find('span').filterWhere((node) => node.text() === 'const');

      expect(codeElement).toHaveLength(1);
      expect(keyword.prop('style')).toEqual(atomOneLight['hljs-keyword']);
      expect(highlightSpy).toHaveBeenCalledWith('javascript', 'const value = "alias";');
      expect(highlightAutoSpy).not.toHaveBeenCalled();
    });
    test.each(['txt', 'log', 'console', 'none'])(
      'unknown language %s is not highlighted',
      (language) => {
        const wrapper = mount(
          <MarkdownViewer value={[`\`\`\`${language}`, 'const value = 1;', '```'].join('\n')} />,
        );
        const codeElement = wrapper.find(`.markdown-viewer pre code.language-${language}`);

        expect(codeElement).toHaveLength(1);
        expect(codeElement.find('span')).toHaveLength(0);
        expect(codeElement.text()).toBe('const value = 1;\n');
        expect(highlightSpy).not.toHaveBeenCalled();
        expect(highlightAutoSpy).not.toHaveBeenCalled();
      },
    );
    test('large code block is not highlighted', () => {
      const largeCode = 'int a = 1;\n'.repeat(MAX_HIGHLIGHTED_LENGTH / 10);
      const wrapper = mount(<MarkdownViewer value={`\`\`\`java\n${largeCode}\`\`\``} />);
      const codeElement = wrapper.find('.markdown-viewer pre code.language-java');

      expect(codeElement).toHaveLength(1);
      expect(codeElement.find('span')).toHaveLength(0);
      expect(highlightSpy).not.toHaveBeenCalled();
    });
    test('same code block is highlighted once', () => {
      const code = ['```java', 'int cached = 1;', '```'].join('\n');
      const first = mount(<MarkdownViewer value={code} />);
      first.unmount();
      const second = mount(<MarkdownViewer value={code} />);
      const keyword = second
        .find('.markdown-viewer pre code span')
        .filterWhere((node) => node.text() === 'int');

      expect(keyword.prop('style')).toEqual(atomOneLight['hljs-keyword']);
      expect(highlightSpy).toHaveBeenCalledTimes(1);
    });
  });
});
