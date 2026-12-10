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

import type { ExtendedTestCase } from 'types/testCase';

import { DraggableTestCaseNameCell } from './draggableTestCaseNameCell';

const mockDragHandleMouseDown = jest.fn();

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

const renderCell = () => {
  act(() => {
    root.render(
      <DraggableTestCaseNameCell
        testCase={TEST_CASE}
        priority="high"
        name={TEST_CASE.name}
        tags={['smoke', 'login']}
        onOpen={onOpen}
      />,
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
    expect(nameLine.getAttribute('title')).toBe('TC-7 Login with a valid password');
    expect(nameLine.querySelector('.priority-icon')).not.toBeNull();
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
});
