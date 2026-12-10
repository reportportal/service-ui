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

import { useRef, useEffect, useCallback, CSSProperties } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { size } from 'es-toolkit/compat';
import { BubblesLoader } from '@reportportal/ui-kit';
import { TreeSortableItem } from '@reportportal/ui-kit/sortable';

import type { TreeDragItem, VoidFn } from '@reportportal/ui-kit/common';
import { createClassnames } from 'common/utils';
import { TransformedFolder } from 'controllers/testCase';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';

import { EmptySearchState } from 'pages/common/emptySearchState';
import { Folder } from '../folder/folder';
import { ROW_HEIGHT_PX } from '../folder/connectorLines';
import { useFlattenedTree, type FlatFolderNode } from '../useFlattenedTree';

import { FOLDER_DRAG_TYPE, EXTERNAL_TREE_DROP_TYPE } from '../constants';
import {
  NO_SCROLL_OVERFLOW_EDGES,
  useScrollOverflowEdges,
  type ScrollOverflowEdges,
} from './useScrollOverflowEdges';

import styles from './virtualFolderTree.scss';

const cx = createClassnames(styles);

export interface VirtualFolderTreeProps {
  folders: TransformedFolder[];
  expandedIds: number[];
  searchQuery: string;
  activeFolderId: number | null;
  instanceKey: TMS_INSTANCE_KEY;
  isSearchFilteredLoading: boolean;
  hasSearchFilteredFolders: boolean;
  hasAnyMatch: boolean;
  pageSearchQuery?: string;
  enableDragAndDrop?: boolean;
  isFlatView?: boolean;
  /** Test cases of every folder together with its subfolders, by folder id. */
  subfolderTotalsById?: Map<number, number>;
  /** "All test cases within subfolders" mode: counters show only the total. */
  showSubfolderTotalsOnly?: boolean;
  hiddenActiveFolderIndicatorId?: number | null;
  // Folders with a drag-and-drop operation in flight: shown with a spinner and not draggable.
  pendingFolderIds?: number[];
  canDropOn?: (draggedItem: TreeDragItem, targetId: string | number) => boolean;
  onFolderClick: (id: number) => void;
  setAllTestCases: VoidFn;
  onToggleFolder: (folder: TransformedFolder) => void;
  onScrollEdgesChange?: (edges: ScrollOverflowEdges) => void;
}

export const VirtualFolderTree = ({
  folders,
  expandedIds,
  searchQuery,
  pageSearchQuery,
  activeFolderId,
  instanceKey,
  isSearchFilteredLoading,
  hasSearchFilteredFolders,
  hasAnyMatch,
  enableDragAndDrop = false,
  isFlatView = false,
  subfolderTotalsById,
  showSubfolderTotalsOnly = false,
  hiddenActiveFolderIndicatorId = null,
  pendingFolderIds,
  canDropOn,
  onFolderClick,
  setAllTestCases,
  onToggleFolder,
  onScrollEdgesChange,
}: VirtualFolderTreeProps) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const flatFolders = useFlattenedTree(folders, expandedIds, searchQuery, isFlatView);
  const flatFoldersRef = useRef(flatFolders);
  // While the filtered folders of a search or filter load, the tree area shows a loader; the tree
  // itself stays on screen (EPMRPP-123508).
  const isTreeContentHidden =
    isSearchFilteredLoading ||
    Boolean(pageSearchQuery && !hasSearchFilteredFolders) ||
    Boolean(searchQuery && !hasAnyMatch);

  const virtualizer = useVirtualizer({
    count: size(flatFolders),
    overscan: 10,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT_PX,
  });

  flatFoldersRef.current = flatFolders;

  const contentSizeKey = isTreeContentHidden
    ? 'hidden'
    : `${size(flatFolders)}:${virtualizer.getTotalSize()}`;

  useScrollOverflowEdges(
    scrollRef,
    isTreeContentHidden ? undefined : onScrollEdgesChange,
    contentSizeKey,
  );

  useEffect(() => {
    if (isTreeContentHidden) {
      onScrollEdgesChange?.(NO_SCROLL_OVERFLOW_EDGES);
    }
  }, [isTreeContentHidden, onScrollEdgesChange]);

  const scrollToActiveFolder = useCallback(
    (folderId: number) => {
      const activeIndex = flatFoldersRef.current.findIndex((node) => node.folder.id === folderId);

      if (activeIndex !== -1) {
        virtualizer.scrollToIndex(activeIndex, { align: 'auto' });
      }
    },
    [virtualizer],
  );

  useEffect(() => {
    if (activeFolderId !== null) {
      scrollToActiveFolder(activeFolderId);
    }
  }, [activeFolderId, scrollToActiveFolder]);

  if (isSearchFilteredLoading) {
    return <BubblesLoader />;
  }

  if ((pageSearchQuery && !hasSearchFilteredFolders) || (searchQuery && !hasAnyMatch)) {
    return <EmptySearchState />;
  }

  const renderRowContent = (
    node: FlatFolderNode,
    nextNodeDepth: number,
    style?: CSSProperties,
    isDragging?: boolean,
    dragRef?: (element: HTMLElement | null) => void,
  ) => (
    <Folder
      node={node}
      activeFolderId={activeFolderId}
      instanceKey={instanceKey}
      searchQuery={searchQuery}
      nextNodeDepth={nextNodeDepth}
      enableDragAndDrop={enableDragAndDrop}
      hasHiddenActiveDescendant={node.folder.id === hiddenActiveFolderIndicatorId}
      totalTestsCount={subfolderTotalsById?.get(node.folder.id)}
      showTotalTestsCountOnly={showSubfolderTotalsOnly}
      isDragging={isDragging}
      isPending={pendingFolderIds?.includes(node.folder.id)}
      dragRef={dragRef}
      style={style}
      onFolderClick={onFolderClick}
      setAllTestCases={setAllTestCases}
      onToggleFolder={onToggleFolder}
    />
  );

  const renderDraggableRow = (
    node: FlatFolderNode,
    nextNodeDepth: number,
    style: CSSProperties,
  ) => (
    <TreeSortableItem
      key={node.folder.id}
      id={node.folder.id}
      index={node.siblingIndex}
      parentId={node.parentId}
      type={FOLDER_DRAG_TYPE}
      hideDefaultPreview
      isDisabled={pendingFolderIds?.includes(node.folder.id)}
      className={cx('virtual-folder-tree__sortable-item')}
      style={style}
      canDropOn={canDropOn}
      acceptExternalDrop
      externalDropType={EXTERNAL_TREE_DROP_TYPE}
    >
      {({
        isDragging,
        dragRef,
      }: {
        isDragging: boolean;
        dragRef: (element: HTMLElement | null) => void;
      }) => renderRowContent(node, nextNodeDepth, undefined, isDragging, dragRef)}
    </TreeSortableItem>
  );

  return (
    <div ref={scrollRef} className={cx('virtual-folder-tree')}>
      <div
        role="tree"
        className={cx('virtual-folder-tree__list')}
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const folder = flatFolders[virtualRow.index];
          const nextNodeDepth = flatFolders[virtualRow.index + 1]?.depth ?? -1;

          const rowStyle: CSSProperties = {
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: virtualRow.size,
            transform: `translateY(${virtualRow.start}px)`,
          };

          return enableDragAndDrop ? (
            renderDraggableRow(folder, nextNodeDepth, rowStyle)
          ) : (
            <Folder
              key={folder.folder.id}
              node={folder}
              activeFolderId={activeFolderId}
              instanceKey={instanceKey}
              searchQuery={searchQuery}
              nextNodeDepth={nextNodeDepth}
              enableDragAndDrop={enableDragAndDrop}
              hasHiddenActiveDescendant={folder.folder.id === hiddenActiveFolderIndicatorId}
              totalTestsCount={subfolderTotalsById?.get(folder.folder.id)}
              showTotalTestsCountOnly={showSubfolderTotalsOnly}
              isPending={pendingFolderIds?.includes(folder.folder.id)}
              style={rowStyle}
              onFolderClick={onFolderClick}
              setAllTestCases={setAllTestCases}
              onToggleFolder={onToggleFolder}
            />
          );
        })}
      </div>
    </div>
  );
};
