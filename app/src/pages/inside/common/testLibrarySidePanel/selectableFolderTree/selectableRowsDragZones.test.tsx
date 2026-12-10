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

import { act, ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { CheckmarkIcon } from '@reportportal/ui-kit';

import { TestCase } from 'types/testCase';

import {
  PanelActionsContextValue,
  PanelStateContextValue,
  TestLibraryPanelProvider,
} from '../testLibraryPanelContext';
import { SelectableTestCase } from '../selectableTestCase';
import { SelectableFolderRow } from './selectableFolderRow';

let mockDragSpec: { canDrag: () => boolean };
let mockIsDragSource = false;

jest.mock('react-dnd', () => ({
  useDrag: (getSpec: () => { canDrag: () => boolean }) => {
    mockDragSpec = getSpec();
    return [{ isDragging: false }, jest.fn(), jest.fn()];
  },
}));

jest.mock('react-dnd-html5-backend', () => ({ getEmptyImage: () => null }));

jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestCases: true }),
}));

jest.mock('../hooks/useDragOpacity', () => ({
  useTestCaseDragOpacity: () => mockIsDragSource,
  useFolderDragOpacity: () => mockIsDragSource,
}));

jest.mock('../selectableTestCase/useTestCaseDragPayload', () => ({
  useTestCaseDragPayload: () => ({ type: 'TEST_CASE', item: {} }),
}));

jest.mock('./useFolderDragPayload', () => ({
  useFolderDragPayload: () => ({ type: 'FOLDER', item: {} }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const HANDLE = 'button[aria-label="Drag to reorder"]';

const renderTestCase = ({ isAdded = false } = {}) => (
  <SelectableTestCase
    testCase={{ id: 1, name: 'Login' } as TestCase}
    isSelected={false}
    isAddedToTestPlan={isAdded}
    depth={0}
    canDrag={!isAdded}
    folderId={10}
    selectedTestCases={[]}
    onToggle={jest.fn()}
  />
);

const renderFolder = () => (
  <TestLibraryPanelProvider
    actions={{} as PanelActionsContextValue}
    state={
      {
        checkboxStatesMap: new Map(),
        batchLoadingFolderIds: new Set(),
        searchPartialFolderIds: new Set(),
      } as PanelStateContextValue
    }
  >
    <SelectableFolderRow
      row={{
        type: 'folder',
        folder: { id: 10, name: 'Auth', testsCount: 1, parentFolderId: null, folders: [] },
        depth: 0,
        isOpen: false,
        hasChildren: true,
        connectorDepths: [],
        isLastChild: false,
      }}
      nextRowDepth={0}
    />
  </TestLibraryPanelProvider>
);

const ROWS = {
  'test case': {
    render: renderTestCase,
    zones: { name: '.selectable-test-case__name', checkbox: '.selectable-test-case__checkbox' },
    dragSourceClass: 'selectable-test-case--drag-source',
  },
  folder: {
    render: renderFolder,
    zones: {
      name: '.selectable-tree__item-name',
      checkbox: '.selectable-tree__item-checkbox',
      chevron: '.selectable-tree__item-content > svg',
    },
    dragSourceClass: 'selectable-tree__item--drag-source',
  },
};

describe('Test Library panel rows: drag by the name', () => {
  let container: HTMLDivElement;
  let root: Root;

  const mount = (element: ReactElement) => {
    act(() => root.render(element));
  };

  const pressOn = (selector: string) => {
    const element = container.querySelector(selector);

    expect(element).not.toBeNull();
    act(() => {
      element?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    });
  };

  beforeEach(() => {
    mockIsDragSource = false;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  describe.each(Object.entries(ROWS))('%s row', (_, { render, zones, dragSourceClass }) => {
    const dragZoneCases = [
      ['the name', zones.name, true],
      ['the handle', HANDLE, true],
      ...Object.entries(zones)
        .filter(([zone]) => zone !== 'name')
        .map(([zone, selector]) => [`the ${zone}`, selector, false]),
    ] as [string, string, boolean][];

    test.each(dragZoneCases)('a press on %s can start a drag: %s', (__, selector, canDrag) => {
      mount(render());

      pressOn(selector);

      expect(mockDragSpec.canDrag()).toBe(canDrag);
    });

    test('a click on the name does not leave the rest of the row draggable', () => {
      mount(render());

      pressOn(zones.name);
      pressOn(zones.checkbox);

      expect(mockDragSpec.canDrag()).toBe(false);
    });

    test('shows the grab cursor on the name', () => {
      mount(render());

      expect(container.querySelector(zones.name)?.className).toContain('--draggable');
    });

    test('marks the source row while dragging', () => {
      mockIsDragSource = true;
      mount(render());

      expect(container.querySelector(`.${dragSourceClass}`)).not.toBeNull();
    });
  });

  test('an added test case is greyed out, has no checkbox and cannot be dragged by its name', () => {
    const checkmark = document.createElement('div');
    const checkmarkRoot = createRoot(checkmark);

    act(() => checkmarkRoot.render(<CheckmarkIcon />));
    mount(renderTestCase({ isAdded: true }));
    pressOn(ROWS['test case'].zones.name);

    const name = container.querySelector(ROWS['test case'].zones.name);

    expect(name?.className).toContain('selectable-test-case__name--added');
    expect(name?.className).not.toContain('--draggable');
    expect(container.querySelector(ROWS['test case'].zones.checkbox)).toBeNull();
    expect(container.querySelector(HANDLE)?.innerHTML).toBe(checkmark.innerHTML);
    expect(mockDragSpec.canDrag()).toBe(false);
    act(() => checkmarkRoot.unmount());
  });
});
