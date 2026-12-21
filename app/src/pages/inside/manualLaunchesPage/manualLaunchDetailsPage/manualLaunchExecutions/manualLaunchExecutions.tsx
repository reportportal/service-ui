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

import { useExecutionExtensions } from 'pages/inside/manualLaunchesPage/executionExtensions';
import { useState, useCallback, useMemo, type KeyboardEvent, type MouseEvent } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';
import { isEmpty } from 'es-toolkit/compat';
import {
  Pagination,
  MeatballMenuIcon,
  Table,
  Selection,
  Button,
  BubblesLoader,
} from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { isEnterOrSpaceKey } from 'common/utils/helperUtils/eventUtils';
import { EmptyPageState } from 'pages/common';
import { useURLBoundPagination } from 'pages/inside/common/testCaseList/useURLBoundPagination';
import { PopoverControl, PopoverItem } from 'pages/common/popoverControl/popoverControl';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { useManualLaunchId, useProjectDetails } from 'hooks/useTypedSelector';
import { MANUAL_LAUNCH_EXECUTION_PAGE, locationSelector } from 'controllers/pages';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import NoResultsIcon from 'common/img/newIcons/no-results-icon-inline.svg';
import { PriorityIcon } from 'pages/inside/common/priorityIcon';
import { AdaptiveTagList } from 'pages/inside/productVersionPage/linkedTestCasesTab/tagList';
import type { TestCasePriority } from 'types/testCase';
import {
  MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE,
  defaultManualLaunchesQueryParams,
  normalizeExecutionStatusFilter,
} from 'controllers/manualLaunch';
import type { TestCaseExecution } from 'controllers/manualLaunch';
import {
  MANUAL_LAUNCHES_PAGE_EVENTS,
  MANUAL_LAUNCHES_PLACE,
} from 'components/main/analytics/events/ga4Events/manualLaunchesPageEvents';
import { ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';
import { ExecutionStatusBadge } from 'pages/inside/manualLaunchesPage/executionStatusBadge';
import { EXECUTION_STATUS_BADGE_LABELS } from 'pages/inside/manualLaunchesPage/executionStatusBadge/constants';

import { useExecutionStatusModal } from '../../manualLaunchExecutionPage/executionStatusConfirmModal';
import { STATUS_CONFIG } from '../../manualLaunchExecutionPage/constants';
import type { ExecutionStatusType } from '../../manualLaunchExecutionPage/types';
import { messages as executionMessages } from '../../manualLaunchExecutionPage/messages';
import { messages as statusMessages } from '../../executionStatusPopover/messages';
import { ManualLaunchExecutionsProps } from './types';
import { ExecutionStatusChip, hasExecutionStatusChip } from './executionStatusChip';
import { ExecutionSidePanel } from './executionSidePanel';
import { ITEMS_PER_PAGE_OPTIONS } from './constants';
import { useDeleteExecutionModal } from './deleteExecutionModal';
import { useOpenExecutionFromStatus } from './useOpenExecutionFromStatus';
import { messages } from './messages';
import { usePruneSelectionToRows } from '../../usePruneSelectionToRows';

import styles from './manualLaunchExecutions.scss';

const cx = createClassnames(styles);

export const ManualLaunchExecutions = ({
  executions,
  pageInfo,
  isLoading,
  searchQuery,
}: ManualLaunchExecutionsProps) => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const location = useSelector(locationSelector);
  const { canManageTestCases, canManageExecutions } = useUserPermissions();
  const [selectedRowIds, setSelectedRowIds] = useState<number[]>([]);
  const launchId = useManualLaunchId();
  const { actions: extensionActions, status: getExtensionStatus } = useExecutionExtensions();
  const hasActions = canManageTestCases || canManageExecutions;
  const { organizationSlug, projectSlug } = useProjectDetails();
  const { openModal: openStatusModal } = useExecutionStatusModal();
  const { openModal: openDeleteExecutionModal } = useDeleteExecutionModal();
  const isAnyRowSelected = !isEmpty(selectedRowIds);
  const [selectedExecutionId, setSelectedExecutionId] = useState<number | null>(null);
  const { openExecutionFromStatus, cancelPendingRun } = useOpenExecutionFromStatus();

  const keepVisibleSelection = usePruneSelectionToRows(executions, setSelectedRowIds);

  const { activePage, pageSize, setPageNumber, setPageSize, totalPages, captions } =
    useURLBoundPagination({
      pageData: pageInfo,
      defaultQueryParams: defaultManualLaunchesQueryParams,
      namespace: MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE,
      shouldSaveUserPreferences: true,
      baseUrl: `/organizations/${organizationSlug}/projects/${projectSlug}/manualLaunches/${launchId}`,
    });

  const hasActiveSearchOrFilters = useMemo(() => {
    const query = location?.query;

    return (
      !!searchQuery ||
      !!query?.filterPriorities ||
      !!query?.filterTags ||
      !!normalizeExecutionStatusFilter(query?.statusFilter)
    );
  }, [searchQuery, location?.query]);

  const handleChangePage = (page: number) => {
    setPageNumber(page);
  };

  const handleChangePageSize = (size: number) => {
    setPageSize(size);
  };

  const handleDeleteExecution = (executionId: number) => {
    const execution = executions.find((exec) => exec.id === executionId);
    if (execution && launchId) {
      openDeleteExecutionModal({ type: 'single', execution, launchId });
    }
  };

  const onClearSelection = useCallback(() => setSelectedRowIds([]), []);

  const handleRowSelect = useCallback((id: number | string) => {
    const numericId = Number(id);
    setSelectedRowIds((prev) =>
      prev.includes(numericId) ? prev.filter((rowId) => rowId !== numericId) : [...prev, numericId],
    );
  }, []);

  const handleSelectAll = useCallback(() => {
    const currentPageIds = executions.map(({ id }) => id);
    const isAllCurrentPageSelected = currentPageIds.every((id) => selectedRowIds.includes(id));

    setSelectedRowIds((prev) =>
      isAllCurrentPageSelected
        ? prev.filter((id) => !currentPageIds.includes(id))
        : [...prev, ...currentPageIds.filter((id) => !prev.includes(id))],
    );
  }, [executions, selectedRowIds]);

  const handleBatchDelete = useCallback(() => {
    if (launchId) {
      trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_START_BULK_DELETE_TEST_EXECUTION);
      openDeleteExecutionModal({
        type: 'batch',
        executionIds: selectedRowIds,
        launchId,
        onClearSelection,
        onKeepSelection: keepVisibleSelection,
      });
    }
  }, [
    selectedRowIds,
    launchId,
    openDeleteExecutionModal,
    onClearSelection,
    keepVisibleSelection,
    trackEvent,
  ]);

  const getPopoverItems = (execution: TestCaseExecution): PopoverItem[][] => {
    const groups: PopoverItem[][] = [];
    if (canManageExecutions) {
      const currentStatus = execution.executionStatus;
      const changeStatus = (status: ExecutionStatusType | ExecutionStatus.TO_RUN) =>
        openStatusModal({
          executionId: execution.id,
          currentStatus,
          status,
          place: MANUAL_LAUNCHES_PLACE.ALL_TEST_EXECUTIONS,
        });
      const actions: PopoverItem[] = (Object.keys(STATUS_CONFIG) as ExecutionStatusType[])
        .filter((status) => status !== currentStatus.toLowerCase())
        .map((status) => ({
          label: (
            <span key={status} className={cx('status-action')}>
              {formatMessage(statusMessages.markAs, {
                status: <ExecutionStatusBadge status={status} />,
              })}
            </span>
          ),
          onClick: () => changeStatus(status),
        }));
      if (currentStatus !== ExecutionStatus.TO_RUN) {
        actions.push({
          label: formatMessage(executionMessages.clearStatus),
          onClick: () => changeStatus(ExecutionStatus.TO_RUN),
        });
      }
      groups.push(actions);
    }
    if (canManageTestCases) {
      groups.push([
        {
          label: formatMessage(messages.deleteExecution),
          onClick: () => handleDeleteExecution(execution.id),
          variant: 'destructive',
        },
      ]);
    }
    if (canManageExecutions && extensionActions.length) {
      groups.push(
        extensionActions.map(({ label, open }) => ({
          label,
          onClick: () => open(execution, document.getElementById(`execution-menu-${execution.id}`)),
        })),
      );
    }
    return groups;
  };

  const handleExecutionNameClick = useCallback(
    (execution: TestCaseExecution) => {
      dispatch({
        type: MANUAL_LAUNCH_EXECUTION_PAGE,
        payload: {
          organizationSlug,
          projectSlug,
          launchId,
          testCaseId: execution.testCaseId,
          executionId: execution.id,
        },
      });
    },
    [dispatch, organizationSlug, projectSlug, launchId],
  );

  const tableData = executions.map((execution) => {
    const stepsCount = execution.manualScenario?.steps?.length ?? null;
    const tags = execution.attributes?.map((attr) => attr.key).filter(Boolean) || [];

    const handleOpenSidePanel = () => {
      cancelPendingRun();
      if (selectedExecutionId !== execution.id) {
        trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_EXECUTION_SIDEBAR);
      }
      setSelectedExecutionId(execution.id);
    };

    const handleNameCellKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (isEnterOrSpaceKey(event)) {
        event.preventDefault();
        handleOpenSidePanel();
      }
    };

    const handleTestNameLinkClick = (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      cancelPendingRun();
      handleExecutionNameClick(execution);
    };

    // Keys pressed on the status button itself must not open the side panel.
    const handleStatusCellKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) {
        handleNameCellKeyDown(event);
      }
    };

    const handleStatusButtonClick = (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      openExecutionFromStatus(execution);
    };

    const isSelected = execution.id === selectedExecutionId;
    const isRunControlDisabled =
      !canManageExecutions && execution.executionStatus === ExecutionStatus.TO_RUN;

    const addon = getExtensionStatus(execution);
    const statusLabel = EXECUTION_STATUS_BADGE_LABELS[execution.executionStatus];
    const trigger = (
      <button
        id={`execution-menu-${execution.id}`}
        type="button"
        aria-label={formatMessage(COMMON_LOCALE_KEYS.ACTIONS) + ' · ' + execution.testCaseName}
        className={cx('execution-actions-button')}
      >
        <MeatballMenuIcon />
      </button>
    );
    const statusCell = (
      <div
        role="button"
        tabIndex={0}
        className={cx('execution-status-cell', 'execution-cell-button', { selected: isSelected })}
        onClick={handleOpenSidePanel}
        onKeyDown={handleStatusCellKeyDown}
      >
        {hasExecutionStatusChip(execution.executionStatus) && (
          <button
            type="button"
            className={cx('execution-status-button')}
            aria-label={addon?.label ?? (statusLabel ? formatMessage(statusLabel) : undefined)}
            disabled={isRunControlDisabled}
            onClick={handleStatusButtonClick}
          >
            <ExecutionStatusChip
              icon={addon?.icon}
              status={execution.executionStatus}
              disabled={isRunControlDisabled}
            />
          </button>
        )}
      </div>
    );

    return {
      id: execution.id,
      name: {
        content: execution.testCaseName,
        component: (
          <div
            role="button"
            tabIndex={0}
            className={cx('execution-name-cell', 'execution-cell-button', { selected: isSelected })}
            onClick={handleOpenSidePanel}
            onKeyDown={handleNameCellKeyDown}
          >
            <div className={cx('first-row')}>
              {execution.testCasePriority && (
                <PriorityIcon
                  priority={execution.testCasePriority as TestCasePriority}
                  className={cx('priority-icon')}
                />
              )}
              <button
                type="button"
                className={cx('test-name-link')}
                title={execution.testCaseName}
                onClick={handleTestNameLinkClick}
              >
                {execution.testCaseName}
              </button>
            </div>
            <div className={cx('tags-section')}>
              <AdaptiveTagList tags={tags} isShowAllView />
            </div>
          </div>
        ),
      },
      steps: {
        content: stepsCount ?? '',
        component: (
          <button
            type="button"
            className={cx('execution-steps-cell', 'execution-cell-button', {
              selected: isSelected,
            })}
            onClick={handleOpenSidePanel}
          >
            {stepsCount === null ? '—' : stepsCount}
          </button>
        ),
      },
      status: {
        content: execution.executionStatus,
        component: statusCell,
      },
      actions: {
        content: '',
        component: hasActions ? (
          <div className={cx('execution-actions-cell')}>
            <PopoverControl items={getPopoverItems(execution)} placement="bottom-end">
              {trigger}
            </PopoverControl>
          </div>
        ) : null,
      },
    };
  });

  const primaryColumn = {
    key: 'name',
    header: formatMessage(messages.nameColumn),
    width: 'auto',
    align: 'left' as const,
  };

  const fixedColumns = [
    {
      key: 'steps',
      header: formatMessage(messages.stepsColumn),
      width: 80,
      align: 'left' as const,
    },
    {
      key: 'status',
      header: formatMessage(messages.statusColumn),
      width: 72,
      align: 'left' as const,
    },
    ...(hasActions
      ? [
          {
            key: 'actions',
            header: '',
            width: 42,
            align: 'center' as const,
          },
        ]
      : []),
  ];

  if (isLoading) {
    return (
      <div className={cx('manual-launch-executions__loader')}>
        <BubblesLoader />
      </div>
    );
  }

  if (isEmpty(executions) && !hasActiveSearchOrFilters) {
    return (
      <div className={cx('manual-launch-executions__empty')}>
        <EmptyPageState emptyIcon={NoResultsIcon} label={formatMessage(messages.noExecutions)} />
      </div>
    );
  }

  const totalItems = pageInfo?.totalElements || 0;
  const hasNoMatchingResults = isEmpty(executions) && hasActiveSearchOrFilters;

  return (
    <>
      <div
        className={cx(
          'manual-launch-executions',
          isAnyRowSelected ? 'manual-launch-executions--with-panel' : '',
        )}
      >
        <div className={cx('controls')}>
          <div className={cx('controls-title')}>{formatMessage(messages.allTestExecutions)}</div>
        </div>
        {hasNoMatchingResults ? (
          <div className={cx('executions-table-wrapper', 'executions-table-wrapper--empty')}>
            <EmptyPageState
              emptyIcon={NoResultsIcon}
              label={formatMessage(COMMON_LOCALE_KEYS.NO_RESULTS)}
              description={formatMessage(messages.noResultsDescription)}
            />
          </div>
        ) : (
          <div className={cx('executions-table-wrapper')}>
            <Table
              data={tableData}
              fixedColumns={fixedColumns}
              primaryColumn={primaryColumn}
              sortableColumns={[]}
              className={cx('executions-table', {
                'executions-table_selectable': canManageTestCases,
              })}
              headerClassName={cx('executions-table-header')}
              bodyClassName={cx('executions-table-body')}
              rowClassName={cx('execution-chip')}
              selectable={canManageTestCases}
              selectedRowIds={selectedRowIds}
              onToggleRowSelection={handleRowSelect}
              onToggleAllRowsSelection={handleSelectAll}
              isSelectAllCheckboxAlwaysVisible
            />
          </div>
        )}
      </div>
      {!hasNoMatchingResults && (
        <div
          className={cx(
            'manual-launch-executions__pagination',
            isAnyRowSelected ? 'manual-launch-executions__pagination--with-panel' : '',
          )}
        >
          <Pagination
            pageSize={pageSize}
            activePage={activePage}
            totalItems={totalItems}
            totalPages={totalPages}
            pageSizeOptions={ITEMS_PER_PAGE_OPTIONS}
            changePage={handleChangePage}
            changePageSize={handleChangePageSize}
            captions={captions}
          />
        </div>
      )}
      {isAnyRowSelected && canManageTestCases && (
        <div className={cx('selection')}>
          <Selection selectedCount={selectedRowIds.length} onClearSelection={onClearSelection} />
          <div className={cx('selection-controls')}>
            <Button variant="danger" onClick={handleBatchDelete}>
              {formatMessage(COMMON_LOCALE_KEYS.DELETE)}
            </Button>
          </div>
        </div>
      )}
      <ExecutionSidePanel
        executionId={selectedExecutionId}
        onClose={() => setSelectedExecutionId(null)}
      />
    </>
  );
};
