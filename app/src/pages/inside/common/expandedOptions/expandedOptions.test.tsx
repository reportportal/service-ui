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

import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { FolderTreeViewMode } from 'common/utils/folderUtils';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import type { TransformedFolder } from 'controllers/testCase';

import { ExpandedOptions } from './expandedOptions';
import type { SearchFilteredData } from './types';

const mockTreeProps = jest.fn();

jest.mock('react-redux', () => ({
  useSelector: () => [],
  useDispatch: () => jest.fn(),
}));
jest.mock('react-dnd', () => ({
  useDrop: () => [{ isDraggingAny: false, isOverFoldersZone: false }, jest.fn()],
}));
jest.mock('hooks/useStorageFolders', () => ({
  useStorageFolders: () => ({
    expandedIds: [1],
    onToggleFolder: jest.fn(),
    setExpandedIds: jest.fn(),
  }),
}));
jest.mock('./useSearchFilteredFolders', () => ({
  useSearchFilteredFolders: () => ({}),
}));
jest.mock('./folderTree/virtualFolderTree', () => ({
  VirtualFolderTree: (props: unknown) => {
    mockTreeProps(props);

    return <div data-testid="tree" />;
  },
}));
jest.mock('./folderTree/folderTreeFooter', () => ({
  FolderTreeFooter: () => <div data-testid="tree-footer" />,
}));
jest.mock('components/main/scrollWrapper', () => ({
  ScrollWrapper: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const folders = [
  {
    id: 1,
    name: 'Parent',
    parentFolderId: null,
    testsCount: 3,
    folders: [{ id: 2, name: 'Child', parentFolderId: 1, testsCount: 5, folders: [] }],
  },
] as TransformedFolder[];

const filteredFolders = [
  { id: 2, name: 'Child', parentFolderId: null, testsCount: 1, folders: [] },
] as TransformedFolder[];

const buildSearchData = (overrides: Partial<SearchFilteredData> = {}): SearchFilteredData => ({
  searchFilteredFolders: [],
  searchFilteredExpandedIds: [],
  isSearchFilteredLoading: false,
  hasSearchFilteredFolders: false,
  handleToggleSearchFilteredFolder: jest.fn(),
  setAllExpandedInFilter: jest.fn(),
  setAllCollapsedInFilter: jest.fn(),
  filteredTotalTestCases: 0,
  ...overrides,
});

type TreeProps = {
  folders: TransformedFolder[];
  expandedIds: number[];
  activeFolderId: number | null;
  hasSearchFilteredFolders: boolean;
};

const lastTreeProps = (): TreeProps => {
  const calls = mockTreeProps.mock.calls as [TreeProps][];

  return calls[calls.length - 1][0];
};

describe('ExpandedOptions', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderOptions = (searchFilteredData: SearchFilteredData, searchQuery = 'no match') =>
    act(() =>
      root.render(
        <IntlProvider locale="en">
          <ExpandedOptions
            folders={folders}
            activeFolderId={1}
            instanceKey={TMS_INSTANCE_KEY.TEST_CASE}
            searchQuery={searchQuery}
            searchFilteredData={searchFilteredData}
            setAllTestCases={jest.fn()}
            onFolderClick={jest.fn()}
            viewMode={FolderTreeViewMode.TREE}
            onViewModeChange={jest.fn()}
          >
            <div data-testid="list">list</div>
          </ExpandedOptions>
        </IntlProvider>,
      ),
    );

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mockTreeProps.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('keeps the whole tree with zero counters and the list when nothing matches', () => {
    renderOptions(buildSearchData());

    const treeProps = lastTreeProps();

    expect(treeProps.folders).toEqual([
      {
        ...folders[0],
        testsCount: 0,
        folders: [{ ...folders[0].folders[0], testsCount: 0 }],
      },
    ]);
    expect(treeProps.expandedIds).toEqual([1]);
    expect(treeProps.activeFolderId).toBe(1);
    expect(treeProps.hasSearchFilteredFolders).toBe(true);
    expect(container.querySelector('[data-testid="tree-footer"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="list"]')).not.toBeNull();
    expect(container.textContent).toContain('All Test Cases0');
  });

  test('shows only the matching folders when the search has matches', () => {
    renderOptions(
      buildSearchData({
        searchFilteredFolders: filteredFolders,
        searchFilteredExpandedIds: [],
        hasSearchFilteredFolders: true,
        filteredTotalTestCases: 1,
      }),
    );

    expect(lastTreeProps().folders).toBe(filteredFolders);
    expect(container.querySelector('[data-testid="list"]')).not.toBeNull();
  });

  test('keeps the tree while the filtered folders are loading', () => {
    renderOptions(buildSearchData({ isSearchFilteredLoading: true }));

    expect(container.querySelector('[data-testid="tree"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="list"]')).toBeNull();
  });

  test('shows the full tree with real counters without a search or filter', () => {
    renderOptions(buildSearchData(), '');

    expect(lastTreeProps().folders).toBe(folders);
  });
});
