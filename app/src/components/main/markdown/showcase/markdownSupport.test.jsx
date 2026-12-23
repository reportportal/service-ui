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
import { mount } from 'enzyme';
import { MarkdownViewer } from '../markdownViewer/markdownViewer';
import support from './markdownSupport.json';
import { renderShowcase } from './renderShowcase';

const SHOWCASE_PATH = path.join(__dirname, 'markdownShowcase.md');
const features = support.groups.flatMap((group) => group.features);

const render = (example) => {
  const wrapper = mount(<MarkdownViewer value={example} />);
  return wrapper.instance().container.current;
};

const isHighlighted = (container) =>
  Array.from(container.querySelectorAll('pre code span')).some((span) => span.style.color);

describe('markdown support', () => {
  test('feature ids are unique', () => {
    const ids = features.map((feature) => feature.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  test('every feature has a known result', () => {
    features.forEach((feature) => {
      expect(Object.keys(support.results)).toContain(feature.result);
    });
  });

  test.each(features.map((feature) => [feature.id, feature]))('%s', (id, feature) => {
    const container = render(feature.example);
    const { selector, noSelector, count, text, highlighted } = feature.expect;

    if (selector) {
      const found = container.querySelectorAll(selector).length;
      if (count === undefined) {
        expect(found).toBeGreaterThan(0);
      } else {
        expect(found).toBe(count);
      }
    }
    if (noSelector) {
      expect(container.querySelectorAll(noSelector)).toHaveLength(0);
    }
    if (text) {
      expect(container.textContent).toContain(text);
    }
    if (highlighted !== undefined) {
      expect(isHighlighted(container)).toBe(highlighted);
    }
  });

  test('markdownShowcase.md is generated from markdownSupport.json', () => {
    const generated = renderShowcase(support);
    if (process.env.UPDATE_MARKDOWN_SHOWCASE) {
      fs.writeFileSync(SHOWCASE_PATH, generated);
    }

    expect(fs.readFileSync(SHOWCASE_PATH, 'utf8')).toBe(generated);
  });
});
