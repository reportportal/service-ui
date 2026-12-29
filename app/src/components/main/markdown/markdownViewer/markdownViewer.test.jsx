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
import { marked } from 'marked';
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
    // the markup is shown as text, so no style element and no element with the overlay id
    expect(container.querySelector('style')).toBeNull();
    expect(container.querySelector('#phish')).toBeNull();
  });

  test('task list items are shown with a box character', () => {
    const viewer = mount(<MarkdownViewer value={'- [ ] open task\n- [x] done task'} />).find(
      '.markdown-viewer',
    );
    const items = viewer.find('li').map((item) => item.text());
    expect(items).toEqual(['\u2610 open task', '\u2611 done task']);
    expect(viewer.find('input')).toHaveLength(0);
    expect(viewer.find('li').map((item) => item.prop('style'))).toEqual([
      { listStyleType: 'none' },
      { listStyleType: 'none' },
    ]);
  });

  test('regular list items keep their bullet', () => {
    const viewer = mount(<MarkdownViewer value={'- item\n- [ ] task'} />).find('.markdown-viewer');
    expect(viewer.find('li').first().prop('style')).toBeUndefined();
  });

  describe('raw HTML', () => {
    const render = (value) => mount(<MarkdownViewer value={value} />).find('.markdown-viewer');

    test('tags from test output are shown as text', () => {
      const viewer = render(
        'expected: <true> but was: <false>\nat com.example.Repo.<init>(Repo.java:31)\n' +
          'Element <button class="btn">Save</button> is not clickable',
      );
      expect(viewer.text()).toContain('expected: <true> but was: <false>');
      expect(viewer.text()).toContain('com.example.Repo.<init>(Repo.java:31)');
      expect(viewer.text()).toContain('<button class="btn">Save</button>');
      expect(viewer.find('button')).toHaveLength(0);
    });

    test('style, image and HTML blocks are not applied', () => {
      const viewer = render(
        '<style>body{filter:invert(1)}</style>\n\n<div style="margin-top:-200px">notice</div>\n\n' +
          'text <img src="https://example.com/a.gif"> end',
      );
      expect(viewer.find('style')).toHaveLength(0);
      expect(viewer.html()).not.toMatch(/<div style/);
      expect(viewer.find('img')).toHaveLength(0);
      expect(viewer.text()).toContain('<style>body{filter:invert(1)}</style>');
      expect(viewer.text()).toContain('<img src="https://example.com/a.gif">');
    });

    test('simple formatting tags without attributes are kept', () => {
      const viewer = render(
        '<details><summary>Response</summary>\n\nbody\n\n</details>\n\nline<br>next <kbd>Ctrl</kbd>',
      );
      expect(viewer.find('details')).toHaveLength(1);
      expect(viewer.find('summary').text()).toEqual('Response');
      expect(viewer.find('br')).toHaveLength(1);
      expect(viewer.find('kbd').text()).toEqual('Ctrl');
    });

    test('a formatting tag with attributes is shown as text', () => {
      const viewer = render('<kbd style="color:red">Ctrl</kbd>');
      expect(viewer.find('kbd')).toHaveLength(0);
      expect(viewer.text()).toContain('<kbd style="color:red">Ctrl</kbd>');
    });

    test('closing tag of a tag shown as text is shown as text too', () => {
      const viewer = render('press <kbd style="color:red">Ctrl</kbd> and <kbd>Esc</kbd>');
      expect(viewer.text()).toContain('press <kbd style="color:red">Ctrl</kbd> and Esc');
      expect(viewer.find('kbd')).toHaveLength(1);
      expect(viewer.find('kbd').text()).toEqual('Esc');
    });

    test('allowed tag names inside attributes and comments are shown as text', () => {
      const viewer = render(
        '<div title="<details>">failure details</div>\n\n' +
          'inline <span title="<kbd>">x</span> and <!-- <br> --> end',
      );
      expect(viewer.find('details')).toHaveLength(0);
      expect(viewer.find('kbd')).toHaveLength(0);
      expect(viewer.find('br')).toHaveLength(0);
      expect(viewer.text()).toContain('<div title="<details>">failure details</div>');
      expect(viewer.text()).toContain('inline <span title="<kbd>">x</span> and <!-- <br> --> end');
    });

    test('entities in raw HTML are shown as written', () => {
      const viewer = render(
        '<div title="&lt;button&gt;">&amp;</div>\n\ninline <b title="&quot;">a &amp; b</b>',
      );
      expect(viewer.text()).toContain('<div title="&lt;button&gt;">&amp;</div>');
      expect(viewer.text()).toContain('<b title="&quot;">');
    });

    test.each(['code', 'pre', 'kbd', 'script', 'KBD'])(
      'markup after an opening <%s> tag shown as text stays text',
      (tagName) => {
        const viewer = render(
          `<${tagName}> then <img/src=x onerror=alert(1)> and <a/href=x>link</a> end`,
        );
        expect(viewer.find('img')).toHaveLength(0);
        expect(viewer.find('a')).toHaveLength(0);
        expect(viewer.text()).toContain('<img/src=x onerror=alert(1)> and <a/href=x>link</a> end');
      },
    );

    test('text inside a kept <kbd> is escaped', () => {
      const viewer = render('<kbd><img/src=x></kbd> after <b/x>');
      expect(viewer.find('kbd')).toHaveLength(1);
      expect(viewer.find('img')).toHaveLength(0);
      expect(viewer.find('kbd').text()).toEqual('<img/src=x>');
      expect(viewer.text()).toContain('after <b/x>');
    });

    test('open tags of one document do not affect the next one', () => {
      expect(render('<details>open\n\n</details>').find('details')).toHaveLength(1);
      expect(render('<details>open').find('details')).toHaveLength(0);
      const viewer = render('text </details>');
      expect(viewer.text()).toContain('text </details>');
    });

    test('an opening tag that is never closed is shown as text', () => {
      const viewer = render('case <kbd> then <img/src=x> after');
      expect(viewer.find('kbd')).toHaveLength(0);
      expect(viewer.find('img')).toHaveLength(0);
      expect(viewer.text()).toContain('case <kbd> then <img/src=x> after');
    });

    test('only the unclosed one of several opening tags is shown as text', () => {
      const viewer = render('a <kbd> b <kbd>Ctrl</kbd> c');
      expect(viewer.find('kbd')).toHaveLength(1);
      expect(viewer.find('kbd').text()).toEqual('Ctrl');
      expect(viewer.text()).toContain('a <kbd> b Ctrl c');
    });

    test('a link in plain text ends before a quote or an angle bracket', () => {
      const viewer = render('case <pre> then <a/href="https://example.com">link</a> after');
      expect(viewer.find('a')).toHaveLength(1);
      expect(viewer.find('a').prop('href')).toEqual('https://example.com');
      expect(viewer.find('a').text()).toEqual('https://example.com');
      expect(viewer.text()).toContain('">link</a> after');
    });

    test('a link in plain text keeps its path and query', () => {
      const viewer = render('build https://ci.example.com/job/1?a=b&c=d done');
      expect(viewer.find('a').prop('href')).toEqual('https://ci.example.com/job/1?a=b&c=d');
    });

    test('markdown tables, links and images still work', () => {
      const viewer = render(
        '| Env | Build |\n|---|---|\n| staging | 1.8.3 |\n\n[CI](https://ci.example.com) ' +
          '![shot](https://example.com/shot.png)',
      );
      expect(viewer.find('table')).toHaveLength(1);
      expect(viewer.find('a').prop('href')).toEqual('https://ci.example.com');
      expect(viewer.find('img').prop('src')).toEqual('https://example.com/shot.png');
    });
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

  test('parses the value only once while it stays the same', () => {
    const parse = jest.spyOn(marked, 'parse');
    const wrapper = mount(<MarkdownViewer value={boldMock} />);
    const parsedTimes = parse.mock.calls.length;

    wrapper.setProps({ className: 'updated' });
    expect(parse).toHaveBeenCalledTimes(parsedTimes);

    wrapper.setProps({ value: italicMock });
    expect(parse.mock.calls.length).toBeGreaterThan(parsedTimes);
    expect(wrapper.find('em').exists()).toBe(true);
    parse.mockRestore();
  });
});
