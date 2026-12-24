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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { OVERLAY_PANEL_Z_INDEX } from 'common/constants/zIndex';
import type { TestCasePriority } from 'types/testCase';

import { PriorityIcon } from './priorityIcon';

describe('PriorityIcon', () => {
  let container: HTMLDivElement;
  let tooltipRoot: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    jest.useFakeTimers();
    tooltipRoot = document.createElement('div');
    tooltipRoot.id = 'tooltip-root';
    document.body.appendChild(tooltipRoot);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    tooltipRoot.remove();
    jest.useRealTimers();
  });

  const renderIcon = (priority: TestCasePriority, withTooltip?: boolean) => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <PriorityIcon priority={priority} withTooltip={withTooltip} />
        </IntlProvider>,
      );
    });
  };

  const hoverIcon = () => {
    act(() => {
      container.firstElementChild?.dispatchEvent(
        new window.MouseEvent('mouseover', { bubbles: true }),
      );
      jest.runOnlyPendingTimers();
    });
  };

  test('shows the priority name in a tooltip on hover', () => {
    renderIcon('high', true);

    expect(tooltipRoot.querySelector('[role="tooltip"]')).toBeNull();

    hoverIcon();

    expect(tooltipRoot.querySelector('[role="tooltip"]')?.textContent).toBe('High');
  });

  test('names an unknown priority "Unspecified"', () => {
    renderIcon('UNKNOWN' as TestCasePriority, true);

    hoverIcon();

    expect(tooltipRoot.querySelector('[role="tooltip"]')?.textContent).toBe('Unspecified');
  });

  test('draws the tooltip above the side panels', () => {
    renderIcon('high', true);

    hoverIcon();

    const tooltip = tooltipRoot.querySelector<HTMLElement>('[role="tooltip"]');

    expect(Number(tooltip?.style.zIndex)).toBeGreaterThan(OVERLAY_PANEL_Z_INDEX);
  });

  test('fits the tooltip to the priority name, without the default minimum width', () => {
    renderIcon('low', true);

    hoverIcon();

    const tooltip = tooltipRoot.querySelector<HTMLElement>('[role="tooltip"]');

    expect(parseFloat(tooltip?.style.minWidth ?? '')).toBe(0);
    expect(tooltip?.style.width).toBe('');
    expect(tooltip?.querySelector('.priority-icon__tooltip')?.textContent).toBe('Low');
  });

  test('gives the icon the priority name for screen readers', () => {
    renderIcon('critical', true);

    const icon = container.firstElementChild;

    expect(icon?.getAttribute('role')).toBe('img');
    expect(icon?.getAttribute('aria-label')).toBe('Critical');
  });

  test('keeps the icon out of the tab order', () => {
    renderIcon('low', true);

    expect(container.firstElementChild?.getAttribute('tabindex')).toBe('-1');
  });

  test('has no tooltip unless asked, for places that show the priority name next to the icon', () => {
    renderIcon('high');

    hoverIcon();

    expect(document.querySelector('[role="tooltip"]')).toBeNull();
  });
});
