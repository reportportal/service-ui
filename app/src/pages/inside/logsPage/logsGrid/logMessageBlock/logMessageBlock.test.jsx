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

import fs from 'fs';
import path from 'path';
import postcssScss from 'postcss-scss';
import { mount } from 'enzyme';
import { LogMessageBlock } from './logMessageBlock';

const STACK_TRACE = [
  'java.lang.AssertionError: expected true',
  '    at com.example.LoginTest.check(LoginTest.java:42)',
  '    at com.example.LoginTest.run(LoginTest.java:17)',
].join('\n');

const getDeclarations = (rule) =>
  rule.nodes
    .filter((node) => node.type === 'decl')
    .reduce((acc, decl) => ({ ...acc, [decl.prop]: decl.value }), {});

const getMarkdownViewerRules = () => {
  const source = fs.readFileSync(path.join(__dirname, 'logMessageBlock.scss'), 'utf8');
  const markdownViewer = postcssScss
    .parse(source)
    .nodes.find((node) => node.type === 'rule' && node.selector === '.markdown-viewer');
  const paragraph = markdownViewer.nodes.find(
    (node) => node.type === 'rule' && node.selector === 'p',
  );

  return { viewer: getDeclarations(markdownViewer), paragraph: getDeclarations(paragraph) };
};

describe('LogMessageBlock in markdown mode', () => {
  test('keeps the leading spaces of stack frames in the rendered paragraph', () => {
    const wrapper = mount(
      <LogMessageBlock
        value={{ message: `!!!MARKDOWN_MODE!!!${STACK_TRACE}` }}
        customProps={{ markdownMode: true }}
      />,
    );

    const paragraphHtml = wrapper.find('p').first().html();

    expect(paragraphHtml).toContain('<br>    at com.example.LoginTest.check(LoginTest.java:42)');
    expect(paragraphHtml).toContain('<br>    at com.example.LoginTest.run(LoginTest.java:17)');
  });

  test('paragraphs keep spaces while the viewer drops the newlines between blocks', () => {
    const { viewer, paragraph } = getMarkdownViewerRules();

    expect(viewer['white-space']).toBe('normal');
    expect(paragraph['white-space']).toBe('pre-wrap');
  });
});
