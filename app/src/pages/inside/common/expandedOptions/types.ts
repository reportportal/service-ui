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

import { ReactNode } from 'react';

import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { FolderTreeViewMode } from 'common/utils/folderUtils';
import { Folder, TransformedFolder } from 'controllers/testCase';
import { TreeDragItem, TreeDropPosition } from '@reportportal/ui-kit/common';
import { ExtendedTestCase } from 'types/testCase';

export interface TestCaseFolderActionOptions {
  // The dragged block: the selected test cases of the page when a selected one is dragged
  testCases?: ExtendedTestCase[];
  // Called with the IDs of the test cases that were actually moved
  onMoved?: (movedTestCaseIds: number[]) => void;
}

export type TestCaseFolderActionCallback = (
  testCase: ExtendedTestCase,
  targetFolderId: number,
  options?: TestCaseFolderActionOptions,
) => void | Promise<void>;

export type FolderTreeViewControl = 'flat_view_active' | 'expand_all' | 'collapse_all';
export type FolderTreeViewControlHandler = (control: FolderTreeViewControl) => void;

export interface SearchFilteredData {
  searchFilteredFolders: TransformedFolder[];
  searchFilteredExpandedIds: number[];
  isSearchFilteredLoading: boolean;
  hasSearchFilteredFolders: boolean;
  handleToggleSearchFilteredFolder: (folder: TransformedFolder) => void;
  setAllExpandedInFilter: () => void;
  setAllCollapsedInFilter: () => void;
  filteredTotalTestCases: number;
}

export interface ExpandedOptionsProps {
  folders: TransformedFolder[];
  activeFolderId: number | null;
  setAllTestCases: () => void;
  onFolderClick: (id: number) => void;
  children: ReactNode;
  instanceKey: TMS_INSTANCE_KEY;
  viewMode: FolderTreeViewMode;
  /** View modes offered in the tree footer. Default: Tree, Flat view, All test cases within subfolders. */
  viewModes?: FolderTreeViewMode[];
  onViewModeChange: (viewMode: FolderTreeViewMode) => void;
  searchQuery?: string;
  searchExtraFilters?: Record<string, string | number | string[]>;
  searchAllFolders?: Folder[];
  searchFilteredData?: SearchFilteredData;
  hideFolderSidebar?: boolean;
  renderCreateFolderButton?: () => ReactNode;
  onMoveFolder?: (
    draggedItem: TreeDragItem,
    targetId: string | number,
    position: TreeDropPosition,
  ) => void;
  onDuplicateFolder?: (
    draggedItem: TreeDragItem,
    targetId: string | number,
    position: TreeDropPosition,
  ) => void;
  onMoveTestCase?: TestCaseFolderActionCallback;
  onDuplicateTestCase?: TestCaseFolderActionCallback;
  onFolderTreeViewControl?: FolderTreeViewControlHandler;
  pendingFolderIds?: number[];
}

export interface UseFolderSearchParams {
  folders: TransformedFolder[];
  expandedIds: number[];
  onToggleFolder: (folder: TransformedFolder) => void;
}
