/*
 * Copyright 2025 EPAM Systems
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

import { memo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDragLayer } from 'react-dnd';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';
import { isEmpty } from 'es-toolkit/compat';
import { BubblesLoader, Table } from '@reportportal/ui-kit';
import { DragLayer } from '@reportportal/ui-kit/sortable';

import { TEST_CASE_LIBRARY_EVENTS } from 'analyticsEvents/testCaseLibraryPageEvents';
import { createClassnames } from 'common/utils';
import type { ExtendedTestCase, TestCasePriority } from 'types/testCase';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { SelectedTestCaseRow } from './types';
import { locationSelector } from 'controllers/pages/typed-selectors';
import {
  TEST_CASE_LIBRARY_PAGE,
  PROJECT_TEST_PLAN_DETAILS_PAGE,
  urlOrganizationAndProjectSelector,
} from 'controllers/pages';
import { ProjectDetails } from 'pages/organization/constants';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { TestPlanSidePanel } from 'pages/inside/testPlansPage/testPlanSidePanel';
import { EmptyPageState } from 'pages/common';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import NoResultsIcon from 'common/img/newIcons/no-results-icon-inline.svg';

import { EXTERNAL_TREE_DROP_TYPE } from 'pages/inside/common/expandedOptions/constants';
import {
  DraggableTestCaseNameCell,
  ExternalTreeDropItem,
  RowDropPlacement,
  TestCaseRowReorder,
} from './draggableTestCaseNameCell';
import { TestCaseExecutionCell } from './testCaseExecutionCell';
import { TestCaseSidePanel } from './testCaseSidePanel';
import { hasSearchConditions } from './filterSidePanel/searchConditions/utils';
import { messages } from './messages';

import styles from './testCaseList.scss';

const cx = createClassnames(styles);

interface TestCaseListProps {
  testCases: ExtendedTestCase[];
  isLoading?: boolean;
  folderTitle: string;
  selectedRowIds: (number | string)[];
  selectedRows: SelectedTestCaseRow[];
  selectable?: boolean;
  instanceKey: TMS_INSTANCE_KEY;
  handleSelectedRows: (rows: SelectedTestCaseRow[]) => void;
  headerControls?: ReactNode;
  // Set when the list can be reordered by drag and drop (Custom order in a folder, Editors only)
  onReorder?: (params: {
    testCaseIds: number[];
    anchorTestCaseId: number;
    placement: RowDropPlacement;
  }) => void;
}

export const TestCaseList = memo(
  ({
    testCases,
    isLoading = false,
    selectedRowIds,
    selectedRows,
    folderTitle,
    selectable = true,
    instanceKey,
    handleSelectedRows,
    headerControls,
    onReorder,
  }: TestCaseListProps) => {
    const { formatMessage } = useIntl();
    const { trackEvent } = useTracking();
    const location = useSelector(locationSelector);
    const [selectedTestCaseId, setSelectedTestCaseId] = useState<number | null>(null);
    const { canManageTestCases } = useUserPermissions();
    const isSelectable = selectable && canManageTestCases;

    const searchQuery = location?.query?.testCasesSearchParams || '';

    const isTestLibraryRoute = location.type === TEST_CASE_LIBRARY_PAGE;
    const isTestPlanRoute = location.type === PROJECT_TEST_PLAN_DETAILS_PAGE;
    const { organizationSlug, projectSlug } = useSelector(
      urlOrganizationAndProjectSelector,
    ) as ProjectDetails;

    // In the library the ID and the name of a test case link to its page
    const getDetailsLink = (testCaseId: number) =>
      isTestLibraryRoute
        ? {
            type: TEST_CASE_LIBRARY_PAGE,
            payload: {
              organizationSlug,
              projectSlug,
              testCasePageRoute: `test-cases/${testCaseId}`,
            },
          }
        : undefined;

    const handleRowOpen = (testCaseId: number) => {
      if (isTestLibraryRoute && selectedTestCaseId !== testCaseId) {
        trackEvent(TEST_CASE_LIBRARY_EVENTS.clickTestCaseRow(String(testCaseId)));
      }
      setSelectedTestCaseId(testCaseId);
    };

    const handleCloseSidePanel = () => {
      setSelectedTestCaseId(null);
    };

    const handleRowSelect = (id: number | string) => {
      const testCase = testCases.find((testCase) => testCase.id === id);

      if (!testCase) {
        return;
      }

      const isCurrentlySelected = selectedRows.some((row) => row.id === id);

      handleSelectedRows(
        isCurrentlySelected
          ? selectedRows.filter((row) => row.id !== id)
          : [
              ...selectedRows,
              { id: testCase.id, folderId: testCase.testFolder.id, name: testCase.name },
            ],
      );
    };

    const handleSelectAll = () => {
      const currentPageTestCaseIds = testCases.map(({ id }) => id);
      const isAllCurrentPageSelected = currentPageTestCaseIds.every((testCaseId) =>
        selectedRowIds.includes(testCaseId),
      );

      const newSelectedRows = isAllCurrentPageSelected
        ? selectedRows.filter((row) => !currentPageTestCaseIds.includes(row.id))
        : [
            ...selectedRows,
            ...testCases
              .filter((testCase) => !selectedRowIds.includes(testCase.id))
              .map((testCase) => ({
                id: testCase.id,
                folderId: testCase.testFolder.id,
                name: testCase.name,
              })),
          ];

      handleSelectedRows(newSelectedRows);
    };

    // Dragging a selected test case moves all selected test cases of this page as one block
    const selectedTestCases = useMemo(
      () => testCases.filter(({ id }) => selectedRowIds.includes(id)),
      [selectedRowIds, testCases],
    );

    const getMovedTestCaseIds = useCallback(
      (draggedTestCaseId: number): number[] =>
        selectedRowIds.includes(draggedTestCaseId)
          ? selectedTestCases.map(({ id }) => id)
          : [draggedTestCaseId],
      [selectedRowIds, selectedTestCases],
    );

    // While a block is dragged, all its rows fade
    const draggedItem = useDragLayer((monitor) =>
      monitor.isDragging() && monitor.getItemType() === EXTERNAL_TREE_DROP_TYPE
        ? monitor.getItem<ExternalTreeDropItem | null>()
        : null,
    );
    const draggedTestCaseIds = useMemo(
      () => new Set(draggedItem?.testCases?.map(({ id }) => id) ?? []),
      [draggedItem],
    );

    // After a drop on a tree folder the moved test cases leave the selection. The move ends
    // later, so it applies to the selection of that moment, not the one of the drop.
    const selectedRowsRef = useRef(selectedRows);

    useEffect(() => {
      selectedRowsRef.current = selectedRows;
    }, [selectedRows]);

    const handleTestCasesMoved = useCallback(
      (movedTestCaseIds: number[]) =>
        handleSelectedRows(
          selectedRowsRef.current.filter(({ id }) => !movedTestCaseIds.includes(id)),
        ),
      [handleSelectedRows],
    );

    const reorder: TestCaseRowReorder | undefined = useMemo(() => {
      if (!onReorder) {
        return undefined;
      }

      return {
        canDrop: (draggedTestCaseId, targetTestCaseId) =>
          testCases.some(({ id }) => id === draggedTestCaseId) &&
          !getMovedTestCaseIds(draggedTestCaseId).includes(targetTestCaseId),
        onDrop: (draggedTestCaseId, targetTestCaseId, placement) =>
          onReorder({
            testCaseIds: getMovedTestCaseIds(draggedTestCaseId),
            anchorTestCaseId: targetTestCaseId,
            placement,
          }),
      };
    }, [onReorder, getMovedTestCaseIds, testCases]);

    const selectedTestPlan = testCases.find((testCase) => testCase.id === selectedTestCaseId);

    const tableData = testCases.map((testCase) => ({
      id: testCase.id,
      name: {
        content: testCase.name,
        component: (
          <div className={cx('cell-wrapper', { selected: testCase.id === selectedTestCaseId })}>
            <DraggableTestCaseNameCell
              testCase={testCase}
              priority={testCase.priority?.toLowerCase() as TestCasePriority}
              name={testCase.name}
              tags={testCase?.attributes?.map(({ key }) => key)}
              searchQuery={searchQuery}
              onOpen={() => handleRowOpen(testCase.id)}
              detailsLink={getDetailsLink(testCase.id)}
              reorder={reorder}
              selectedTestCases={selectedTestCases}
              isInDraggedBlock={draggedTestCaseIds.has(testCase.id)}
              onTestCasesMoved={handleTestCasesMoved}
            />
          </div>
        ),
      },
      lastExecution: {
        content: testCase.updatedAt,
        component: (
          <TestCaseExecutionCell
            testCase={testCase}
            instanceKey={instanceKey}
            onRowClick={() => handleRowOpen(testCase.id)}
          />
        ),
      },
    }));

    const primaryColumn = {
      key: 'name',
      header: formatMessage(messages.nameHeader),
      width: 'auto',
      align: 'left' as const,
    };

    const fixedColumns = [
      {
        key: 'lastExecution',
        header: formatMessage(messages.executionHeader),
        width: instanceKey === TMS_INSTANCE_KEY.TEST_CASE ? 190 : 220,
        align: 'left' as const,
      },
    ];

    const hasActiveSearchOrFilters =
      !!location?.query?.testCasesSearchParams ||
      !!location?.query?.filterPriorities ||
      !!location?.query?.filterTags ||
      !!location?.query?.filterRequirements ||
      hasSearchConditions(location?.query?.filterSearch);

    return (
      <div className={cx('test-case-list')}>
        <div className={cx('controls')}>
          <div className={cx('controls-title')}>{folderTitle}</div>
          {headerControls}
        </div>
        {isLoading ? (
          <div className={cx('test-case-list', 'loading')}>
            <BubblesLoader />
          </div>
        ) : (
          <>
            {isEmpty(testCases) ? (
              <div
                className={cx('no-results', {
                  'no-results--search': hasActiveSearchOrFilters,
                })}
              >
                <div className={cx('no-results-message')}>
                  {hasActiveSearchOrFilters ? (
                    <EmptyPageState
                      label={formatMessage(COMMON_LOCALE_KEYS.NO_RESULTS)}
                      description={formatMessage(messages.noResultsDescription)}
                      emptyIcon={NoResultsIcon}
                    />
                  ) : (
                    formatMessage(messages.noResultsEmptyMessage)
                  )}
                </div>
              </div>
            ) : (
              <>
                <DragLayer
                  type={EXTERNAL_TREE_DROP_TYPE}
                  previewClassName={cx('test-case-drag-preview')}
                  renderPreview={(item: {
                    id: number | string;
                    testCase?: ExtendedTestCase;
                    testCases?: ExtendedTestCase[];
                  }) => {
                    const draggedTestCase =
                      item.testCase ?? testCases.find((testCase) => testCase.id === item.id);
                    const movedCount = item.testCases?.length ?? 1;

                    return (
                      <span className={cx('test-case-drag-preview__text')}>
                        {movedCount > 1
                          ? formatMessage(messages.selectedTestCasesDragPreview, {
                              count: movedCount,
                            })
                          : draggedTestCase?.name}
                      </span>
                    );
                  }}
                />
                <Table
                  selectable={isSelectable}
                  onToggleRowSelection={handleRowSelect}
                  selectedRowIds={selectedRowIds}
                  data={tableData}
                  fixedColumns={fixedColumns}
                  primaryColumn={primaryColumn}
                  sortableColumns={[]}
                  onToggleAllRowsSelection={handleSelectAll}
                  className={cx('test-case-table', {
                    'test-case-table_selectable': isSelectable,
                  })}
                  rowClassName={`${cx('test-case-table-row')} test-case-table-row-global`}
                  isSelectAllCheckboxAlwaysVisible
                />
              </>
            )}
            {isTestLibraryRoute &&
              createPortal(
                <TestCaseSidePanel
                  testCase={selectedTestPlan}
                  isVisible={!!selectedTestCaseId}
                  onClose={handleCloseSidePanel}
                />,
                document.body,
              )}
            {isTestPlanRoute &&
              createPortal(
                <TestPlanSidePanel
                  testPlan={selectedTestPlan}
                  isVisible={!!selectedTestCaseId}
                  onClose={handleCloseSidePanel}
                />,
                document.body,
              )}
          </>
        )}
      </div>
    );
  },
);
