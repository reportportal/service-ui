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

import { act, type MouseEvent, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import type { ExtendedTestCase } from 'types/testCase';

import { DraggableTestCaseNameCell, TestCaseRowReorder } from './draggableTestCaseNameCell';

const mockDragHandleMouseDown = jest.fn();

interface DropSpec {
  canDrop: (item: { id: number }) => boolean;
  drop: (item: { id: number }, monitor: { getClientOffset: () => null }) => void;
}

let mockDropSpec: DropSpec | null = null;
const mockDropRef = jest.fn();

// the rows of a Custom order list are drop targets for reordering
jest.mock('react-dnd', () => ({
  useDrop: (createSpec: () => DropSpec) => {
    mockDropSpec = createSpec();

    return [{ isOver: false }, mockDropRef];
  },
}));

jest.mock('components/main/draggableTableRow', () => ({
  useDraggableRow: () => ({
    dragSourceRef: () => {},
    handleDragHandleMouseDown: mockDragHandleMouseDown,
  }),
}));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestCases: true }),
}));

// stands in for the ui-kit tag list: a tag and its "+N" toggle
jest.mock('pages/inside/productVersionPage/linkedTestCasesTab/tagList', () => ({
  AdaptiveTagList: ({ tags }: { tags: string[] }) => (
    <div className="tag-list">
      <span className="tag">{tags[0]}</span>
      <button type="button" className="show-all">
        +{tags.length - 1}
      </button>
    </div>
  ),
}));

// stands in for the router link: an anchor with its route
jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: ({
    to,
    onClick,
    className,
    draggable,
    children,
  }: {
    to: unknown;
    onClick?: (event: MouseEvent) => void;
    className?: string;
    draggable?: boolean;
    children?: ReactNode;
  }) => (
    <a
      href="#test-case"
      data-to={JSON.stringify(to)}
      onClick={(event) => {
        event.preventDefault();
        onClick?.(event);
      }}
      className={className}
      draggable={draggable}
    >
      {children}
    </a>
  ),
}));

const DETAILS_LINK = {
  type: 'TEST_CASE_LIBRARY_PAGE',
  payload: { organizationSlug: 'org', projectSlug: 'project', testCasePageRoute: 'test-cases/7' },
};

const TEST_CASE = {
  id: 7,
  displayId: 'TC-7',
  name: 'Login with a valid password',
  testFolder: { id: 3 },
} as ExtendedTestCase;

const onOpen = jest.fn();

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const renderCell = (reorder?: TestCaseRowReorder, detailsLink?: object) => {
  act(() => {
    root.render(
      <IntlProvider locale="en">
        <div className="test-case-table-row-global">
          <DraggableTestCaseNameCell
            testCase={TEST_CASE}
            priority="high"
            name={TEST_CASE.name}
            tags={['smoke', 'login']}
            onOpen={onOpen}
            detailsLink={detailsLink}
            reorder={reorder}
          />
        </div>
      </IntlProvider>,
    );
  });
};

const click = (selector: string) => {
  act(() => {
    container
      .querySelector(selector)
      ?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, button: 0 }));
  });
};

describe('DraggableTestCaseNameCell', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    renderCell();
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  test('renders the name line as one focusable button with the priority, ID and name', () => {
    const buttons = container.querySelectorAll('button[type="button"]');
    const nameLine = buttons[0];

    expect(nameLine.textContent).toBe('TC-7Login with a valid password');
    // the full name is a hint on the ID and the name, not over the priority icon
    expect(nameLine.hasAttribute('title')).toBe(false);
    expect(nameLine.querySelector('.business-id')?.getAttribute('title')).toBe(
      'TC-7 Login with a valid password',
    );
    expect(nameLine.querySelector('.test-name')?.getAttribute('title')).toBe(
      'TC-7 Login with a valid password',
    );
    expect(nameLine.querySelector('.priority-icon')?.closest('[title]')).toBeNull();
    expect(nameLine.querySelector('.priority-icon')).not.toBeNull();
    // the priority tooltip wrapper must not add a tab stop inside the button
    expect(nameLine.querySelector('.priority-icon')?.getAttribute('tabindex')).toBe('-1');
    expect(nameLine.querySelector('button')).toBeNull();
  });

  test.each([
    ['the priority icon', '.priority-icon'],
    ['the ID', '.business-id'],
    ['the name', '.test-name'],
  ])('opens the test case on a click on %s', (_, selector) => {
    click(selector);

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['a tag', '.tag'],
    ['the "+N" toggle', '.show-all'],
    ['the drag handle', '.drag-handle'],
  ])('does not open the test case on a click on %s', (_, selector) => {
    expect(container.querySelector(selector)?.closest('.name-line')).toBeNull();

    click(selector);

    expect(onOpen).not.toHaveBeenCalled();
  });

  test('keeps the drag handle working', () => {
    act(() => {
      container
        .querySelector('.drag-handle')
        ?.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
    });

    expect(mockDragHandleMouseDown).toHaveBeenCalledTimes(1);
  });

  describe('in a list that can be reordered (Custom order)', () => {
    const reorder = { canDrop: jest.fn(() => true), onDrop: jest.fn() };

    beforeEach(() => {
      renderCell(reorder);
    });

    test('makes the row a drop target', () => {
      expect(mockDropRef).toHaveBeenLastCalledWith(
        container.querySelector('.test-case-table-row-global'),
      );
    });

    test('still opens the test case on a click on the name line', () => {
      click('.test-name');

      expect(onOpen).toHaveBeenCalledTimes(1);
    });

    test('does not open the test case on a press and a click on the drag handle', () => {
      act(() => {
        container
          .querySelector('.drag-handle')
          ?.dispatchEvent(new window.MouseEvent('mousedown', { bubbles: true }));
      });
      click('.drag-handle');

      expect(mockDragHandleMouseDown).toHaveBeenCalledTimes(1);
      expect(onOpen).not.toHaveBeenCalled();
    });

    test('reorders on a drop on the row without opening the test case', () => {
      act(() => {
        mockDropSpec?.drop({ id: 5 }, { getClientOffset: () => null });
      });

      expect(reorder.onDrop).toHaveBeenCalledWith(5, TEST_CASE.id, 'after');
      expect(onOpen).not.toHaveBeenCalled();
    });
  });

  test('does not make the row a drop target without reordering', () => {
    expect(mockDropRef).toHaveBeenLastCalledWith(null);
  });

  describe('with a link to the test case page (Test Case Library)', () => {
    const TABBABLE_SELECTOR = 'a[href], button, [tabindex]:not([tabindex="-1"])';

    beforeEach(() => {
      renderCell(undefined, DETAILS_LINK);
    });

    test('renders the ID and the name as one link and the only tab stop of the name line', () => {
      const nameLine = container.querySelector('.name-line');
      const link = nameLine?.querySelector('a');

      expect(JSON.parse(link?.getAttribute('data-to') ?? '')).toEqual(DETAILS_LINK);
      expect(link?.textContent).toBe('TC-7Login with a valid password');
      expect(link?.querySelector('.business-id')).not.toBeNull();
      expect(link?.querySelector('.test-name')).not.toBeNull();
      expect(link?.querySelector('.priority-icon')).toBeNull();
      expect(link?.getAttribute('draggable')).toBe('false');
      expect(Array.from(nameLine?.querySelectorAll(TABBABLE_SELECTOR) ?? [])).toEqual([link]);
      expect(container.querySelectorAll('a')).toHaveLength(1);
    });

    test.each([
      ['the ID', '.business-id'],
      ['the name', '.test-name'],
    ])('opens the test case page, not the side panel, on a click on %s', (_, selector) => {
      expect(container.querySelector(selector)?.closest('a')).not.toBeNull();

      click(selector);

      expect(onOpen).not.toHaveBeenCalled();
    });

    test.each([
      ['the priority icon', '.priority-icon'],
      ['the empty space of the name line', '.name-line'],
      ['a tag', '.tag'],
      ['the empty space of the item', '.name-section'],
    ])('opens the side panel on a click on %s', (_, selector) => {
      expect(container.querySelector(selector)?.closest('a')).toBeNull();

      click(selector);

      expect(onOpen).toHaveBeenCalledTimes(1);
    });

    test.each([
      ['the item opens the side panel', '.name-section', 1],
      ['the link does not open the side panel', '.name-section a', 0],
      ['the "+N" toggle does not open the side panel', '.show-all', 0],
    ])('Enter on %s', (_, selector, calls) => {
      const item = container.querySelector('.name-section');

      expect(item?.getAttribute('role')).toBe('button');
      expect(item?.getAttribute('tabindex')).toBe('0');

      act(() => {
        container
          .querySelector(selector)
          ?.dispatchEvent(new window.KeyboardEvent('keydown', { bubbles: true, key: 'Enter' }));
      });

      expect(onOpen).toHaveBeenCalledTimes(calls);
    });

    test.each([
      ['the "+N" toggle', '.show-all'],
      ['the drag handle', '.drag-handle'],
    ])('does not open anything on a click on %s', (_, selector) => {
      expect(container.querySelector(selector)?.closest('a')).toBeNull();

      click(selector);

      expect(onOpen).not.toHaveBeenCalled();
    });
  });
});
