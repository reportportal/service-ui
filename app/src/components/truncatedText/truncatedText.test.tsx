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

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { TruncatedText } from './truncatedText';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LONG_NAME = 'A folder name that does not fit';

let container: HTMLDivElement;
let tooltipRoot: HTMLDivElement;
let root: Root;
let scrollWidth = 0;

const renderText = () => {
  act(() => {
    root.render(createElement(TruncatedText, { text: LONG_NAME }));
  });
};

describe('TruncatedText', () => {
  beforeAll(() => {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get: () => scrollWidth,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 100,
    });
  });

  afterAll(() => {
    delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
    delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  });

  beforeEach(() => {
    jest.useFakeTimers();
    tooltipRoot = document.createElement('div');
    tooltipRoot.id = 'tooltip-root';
    container = document.createElement('div');
    document.body.append(tooltipRoot, container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
    tooltipRoot.remove();
    jest.useRealTimers();
  });

  test('renders only the text, without a tooltip and a native title, when it fits', () => {
    scrollWidth = 100;
    renderText();

    expect(container.textContent).toBe(LONG_NAME);
    expect(container.querySelector('[tabindex]')).toBeNull();
    expect(container.querySelector('[title]')).toBeNull();
  });

  test('shows the full text in the DS tooltip without an extra tab stop when it is cut', () => {
    scrollWidth = 300;
    renderText();

    const wrapper = container.querySelector('[tabindex]');

    expect(wrapper?.getAttribute('tabindex')).toBe('-1');
    expect(container.querySelector('[title]')).toBeNull();

    act(() => {
      wrapper?.dispatchEvent(new window.MouseEvent('mouseover', { bubbles: true }));
      jest.advanceTimersByTime(400);
    });

    expect(tooltipRoot.textContent).toBe(LONG_NAME);
  });
});
