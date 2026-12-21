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

import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { PopoverControl } from './popoverControl';

interface MockNavLinkProps {
  to: unknown;
  className?: string;
  onClick?: () => void;
  children?: ReactNode;
}

const mockCreateElement = createElement;

jest.mock('components/main/navLink', () => ({
  NavLink: ({ to, className, onClick, children }: MockNavLinkProps) =>
    mockCreateElement(
      'a',
      { href: `/${(to as { type: string }).type}`, className, onClick },
      children,
    ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const renderControl = (items: Parameters<typeof PopoverControl>[0]['items']) => {
  act(() => {
    root.render(
      createElement(PopoverControl, { items, isOpened: true, setIsOpened: jest.fn() }, 'open'),
    );
  });
};

describe('PopoverControl', () => {
  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  test('renders an item with a link as an anchor and other items as buttons', () => {
    const onAction = jest.fn();

    renderControl([
      { label: 'Folder', link: { type: 'FOLDER_PAGE' } },
      { label: 'Action', onClick: onAction },
    ]);

    const link = document.querySelector('li a');
    const buttons = Array.from(document.querySelectorAll('li button'));

    expect(link?.textContent?.trim()).toBe('Folder');
    expect(link?.getAttribute('href')).toBe('/FOLDER_PAGE');
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(['Action']);
  });

  test('keeps a formatted label inside the clickable menu item', () => {
    const onClick = jest.fn();
    const label = createElement('span', null, 'Mark as ', createElement('span', null, 'Passed'));

    renderControl([{ label, onClick }]);

    const status = document.querySelector<HTMLElement>('li button span span');
    expect(status?.textContent).toBe('Passed');
    act(() => status?.click());
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  test('renders a disabled item with a link as a disabled button', () => {
    renderControl([{ label: 'Folder', link: { type: 'FOLDER_PAGE' }, disabled: true }]);

    expect(document.querySelector('li a')).toBeNull();
    expect(document.querySelector('li button')?.hasAttribute('disabled')).toBe(true);
  });
});
