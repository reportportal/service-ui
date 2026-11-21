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

import { useState, useCallback, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';
import { isEmpty, noop, countBy } from 'es-toolkit/compat';
import { Button, MeatballMenuIcon, Pagination, Selection, Tooltip } from '@reportportal/ui-kit';

import {
  TEST_CASE_BULK_OPERATION_ELEMENT_NAME,
  TEST_CASE_LIBRARY_EVENTS,
  type TestCaseBulkOperationElementName,
} from 'analyticsEvents/testCaseLibraryPageEvents';
import { createClassnames } from 'common/utils';
import { TestCaseList } from 'pages/inside/common/testCaseList';
import {
  ITEMS_PER_PAGE_OPTIONS,
  TEST_CASE_LIST_NAMESPACE,
  TestCasePageDefaultValues,
} from 'pages/inside/common/testCaseList/constants';
import { TestCase } from 'types/testCase';
import {
  getNativeTestCaseSummary,
  getTestCasePresentation,
  hasNativeTestCaseData,
} from 'common/utils/nativeTestCase';
import { Page } from 'types/common';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { SelectedTestCaseRow } from 'pages/inside/common/testCaseList/types';
import { PopoverControl, PopoverItem } from 'pages/common/popoverControl/popoverControl';
import { showModalAction } from 'controllers/modal';
import { showWarningNotification } from 'controllers/notification';
import {
  locationQuerySelector,
  payloadSelector,
  updatePagePropertiesAction,
  urlFolderIdSelector,
} from 'controllers/pages';
import { foldersSelector } from 'controllers/testCase';
import { projectKeySelector } from 'controllers/project/selectors/typed-selectors';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { useHasTestPlans } from 'hooks/useHasTestPlans';
import { useURLBoundPagination } from 'pages/inside/common/testCaseList/useURLBoundPagination';
import { useProjectDetails } from 'hooks/useTypedSelector';
import { useAiFactoryEnabled } from 'controllers/aiFactory';
import { getTestCaseAiQueryParams } from 'controllers/testCase/actionCreators';
import { BulkApproveButton } from 'pages/inside/aiFactory/approval';
import {
  automationDisabledMessages,
  automationMessages,
  getNativeAutomationCandidate,
  getNativeAutomationState,
  isAutomationDemoEnabled,
  partitionAutomationSelection,
  useAutomationModal,
  useAutomationPipeline,
  type AutomationPipelineGate,
} from 'pages/inside/aiFactory/automation';
import {
  formatSkippedDrafts,
  partitionReadyOnlySelection,
  readyOnlyMessages,
} from 'pages/inside/aiFactory/readyOnlyGate';
import {
  QuickFilters,
  useIterationNumber,
  type QuickFiltersValue,
} from 'pages/inside/aiFactory/library';

import { CHANGE_PRIORITY_MODAL_KEY } from './changePriorityModal';
import { messages } from './messages';
import { FolderEmptyState } from '../emptyState/folder/folderEmptyState';
import { commonMessages } from '../commonMessages';
import { isManualScenarioEmpty } from '../addToLaunchButton/isManualScenarioEmpty';
import { useAddTestCasesToTestPlanModal } from '../addTestCasesToTestPlanModal/useAddTestCasesToTestPlanModal';
import { useBatchDuplicateTestCasesModal } from './batchDuplicateTestCasesModal';
import { useBatchDeleteTestCasesModal } from './batchDeleteTestCasesModal';
import { useMoveTestCaseModal } from '../moveTestCaseModal';
import { useBatchEditTagsModal } from './batchEditTagsModal';
import { useAddToLaunchModal } from '../addToLaunchModal';
import { useRefetchCurrentTestCases } from '../hooks/useRefetchCurrentTestCases';

import styles from './allTestCasesPage.scss';

const cx = createClassnames(styles);
const EMPTY_SELECTION: SelectedTestCaseRow[] = [];

interface AllTestCasesPageProps {
  testCases: TestCase[];
  testCasesPageData: Page;
  isLoading: boolean;
  instanceKey: TMS_INSTANCE_KEY;
  reviewQueueCount?: number;
}

interface BulkAutomationActionProps {
  disabledMessage: string;
  isEnabled: boolean;
  isVisible: boolean;
  label: string;
  onClick: () => void;
}

const renderBulkAutomationAction = ({
  disabledMessage,
  isEnabled,
  isVisible,
  label,
  onClick,
}: BulkAutomationActionProps) => {
  if (!isVisible) {
    return null;
  }

  if (isEnabled) {
    return (
      <Button variant="ghost" onClick={onClick} data-automation-id="bulk-automate-test-cases">
        {label}
      </Button>
    );
  }

  return (
    <Tooltip wrapperClassName={cx('tooltip-wrapper')} placement="top" content={disabledMessage}>
      <Button variant="ghost" disabled data-automation-id="bulk-automate-test-cases">
        {label}
      </Button>
    </Tooltip>
  );
};

interface FolderEmptyStateVisibility {
  hasAiFilters: boolean;
  hasPriorityFilter: boolean;
  hasSearchQuery: boolean;
  hasTagFilter: boolean;
  hasTestCases: boolean;
  isAiFactoryEnabled: boolean;
  isLoading: boolean;
}

const shouldShowFolderEmptyState = ({
  hasAiFilters,
  hasPriorityFilter,
  hasSearchQuery,
  hasTagFilter,
  hasTestCases,
  isAiFactoryEnabled,
  isLoading,
}: FolderEmptyStateVisibility) =>
  !hasTestCases &&
  !isLoading &&
  !hasSearchQuery &&
  !hasPriorityFilter &&
  !hasTagFilter &&
  (!isAiFactoryEnabled || !hasAiFilters);

const getReadyOnlySelection = (
  selectedRowIds: number[],
  testCases: (TestCase | SelectedTestCaseRow)[],
  isAiFactoryEnabled: boolean,
) => {
  const selection = partitionReadyOnlySelection(
    selectedRowIds,
    testCases.map((testCase) => ({
      ...testCase,
      lifecycle: isAiFactoryEnabled
        ? (getNativeTestCaseSummary(testCase)?.status ?? testCase.lifecycle)
        : testCase.lifecycle,
    })),
    isAiFactoryEnabled,
  );
  return {
    ...selection,
    hasOnlyDraftsSelected: selection.skippedDrafts.length > 0 && selection.eligibleIds.length === 0,
  };
};

const getBulkAutomationState = (
  selectedTestCases: (TestCase | SelectedTestCaseRow)[],
  isAiFactoryEnabled: boolean,
  projectKey: string,
  canAutomateTestCases: boolean,
  automationPipeline: AutomationPipelineGate,
) => {
  const hasNativeSelection = isAiFactoryEnabled && selectedTestCases.some(hasNativeTestCaseData);
  const isNativeAutomationSelection =
    hasNativeSelection &&
    Boolean(projectKey) &&
    selectedTestCases.every(
      (testCase) => hasNativeTestCaseData(testCase) && getNativeAutomationState(testCase),
    );
  const isCiUnavailable = isNativeAutomationSelection && !automationPipeline.pipelineId;
  const automationCandidates = isNativeAutomationSelection
    ? selectedTestCases.map((testCase) => getNativeAutomationCandidate(testCase))
    : selectedTestCases;
  const { eligible, skipped } = partitionAutomationSelection(automationCandidates);
  const skipReasons = new Set(skipped.map(({ reason }) => reason));
  const eligibilityMessage =
    skipReasons.size === 1
      ? automationDisabledMessages[skipped[0].reason]
      : automationMessages.unavailableSelection;

  return {
    hasNativeSelection,
    isNativeAutomationSelection,
    automationCandidates,
    automationDisabledMessage: isCiUnavailable
      ? automationPipeline.disabledMessage ?? automationMessages.unavailableCiConnection
      : eligibilityMessage,
    isBulkAutomationEnabled: !isCiUnavailable && eligible.length > 0,
    isBulkAutomationVisible:
      isAiFactoryEnabled &&
      canAutomateTestCases &&
      (!hasNativeSelection || isNativeAutomationSelection),
  };
};

export const AllTestCasesPage = ({
  testCases,
  isLoading,
  instanceKey,
  testCasesPageData,
  reviewQueueCount,
}: AllTestCasesPageProps) => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const { organizationSlug, projectSlug } = useProjectDetails();
  const selectionScope = `${organizationSlug}/${projectSlug}`;
  const projectKey = useSelector(projectKeySelector);
  const payload = useSelector(payloadSelector);
  const query = useSelector(locationQuerySelector);
  const { setPageNumber, setPageSize, captions, activePage, pageSize, totalPages } =
    useURLBoundPagination({
      pageData: testCasesPageData,
      defaultQueryParams: TestCasePageDefaultValues,
      namespace: TEST_CASE_LIST_NAMESPACE,
      shouldSaveUserPreferences: true,
      baseUrl: `/organizations/${organizationSlug}/projects/${projectSlug}/testLibrary${payload.testCasePageRoute ? '/' + payload.testCasePageRoute : ''}`,
    });
  const [selection, setSelection] = useState({ scope: selectionScope, rows: EMPTY_SELECTION });
  let selectedRows = selection.rows;
  if (selection.scope !== selectionScope) {
    selectedRows = EMPTY_SELECTION;
    setSelection({ scope: selectionScope, rows: selectedRows });
  }
  const folderId = useSelector(urlFolderIdSelector);
  // The selection survives paging but not a change of folder, search or filters, so a bulk action
  // never applies to test cases that are no longer in the list on screen.
  const selectionScopeKey = [
    folderId,
    query?.testCasesSearchParams,
    query?.filterPriorities,
    query?.filterTags,
  ].join('|');
  const [selectionScope, setSelectionScope] = useState(selectionScopeKey);

  if (selectionScope !== selectionScopeKey) {
    setSelectionScope(selectionScopeKey);
    setSelectedRows([]);
  }
  const folders = useSelector(foldersSelector);
  const dispatch = useDispatch();
  const { openModal: openAddToTestPlanModal } = useAddTestCasesToTestPlanModal();
  const { openModal: openAddToLaunchModal } = useAddToLaunchModal();
  const { openModal: openBatchDuplicateToFolderModal } = useBatchDuplicateTestCasesModal();
  const { openModal: openBatchDeleteTestCasesModal } = useBatchDeleteTestCasesModal();
  const { openModal: openMoveTestCaseModal } = useMoveTestCaseModal();
  const { openModal: openBatchEditTagsModal } = useBatchEditTagsModal();
  const { openModal: openAutomationModal } = useAutomationModal();
  const { canAutomateTestCases, canManageTestCases, canReviewAiTestCases } = useUserPermissions();
  const { hasTestPlans } = useHasTestPlans();
  const isAiFactoryEnabled = useAiFactoryEnabled();
  const refetchCurrentTestCases = useRefetchCurrentTestCases();
  const { lifecycle, ai, iteration } = getTestCaseAiQueryParams(query);
  const hasAiFilters = Boolean(lifecycle || ai || iteration);
  const iterationNumber = useIterationNumber(
    isAiFactoryEnabled ? iteration : undefined,
    testCases,
    !isLoading,
  );

  const isAnyRowSelected = !isEmpty(selectedRows);
  const selectedRowIds = useMemo(() => selectedRows.map((row) => row.id), [selectedRows]);
  const selectedTestCases = useMemo(
    () =>
      selectedRows.map((row) =>
        getTestCasePresentation(
          testCases.find(({ id }) => id === row.id) ?? row,
          isAiFactoryEnabled,
        ),
      ),
    [selectedRows, testCases, isAiFactoryEnabled],
  );
  const automationPipeline = useAutomationPipeline(
    projectKey,
    isAiFactoryEnabled &&
      canAutomateTestCases &&
      selectedTestCases.some((testCase) => Boolean(getNativeAutomationState(testCase))),
  );
  const {
    hasNativeSelection,
    isNativeAutomationSelection,
    automationCandidates,
    automationDisabledMessage,
    isBulkAutomationEnabled,
    isBulkAutomationVisible,
  } = useMemo(
    () =>
      getBulkAutomationState(
        selectedTestCases,
        isAiFactoryEnabled,
        projectKey,
        canAutomateTestCases,
        automationPipeline,
      ),
    [selectedTestCases, isAiFactoryEnabled, projectKey, canAutomateTestCases, automationPipeline],
  );
  const { eligibleIds, skippedDrafts, hasOnlyDraftsSelected } = useMemo(
    () => getReadyOnlySelection(selectedRowIds, selectedTestCases, isAiFactoryEnabled),
    [isAiFactoryEnabled, selectedRowIds, selectedTestCases],
  );

  const isAddToLaunchDisabled = useMemo(() => {
    const loadedEligibleTestCases = eligibleIds
      .map((id) => testCases.find((testCase) => testCase.id === id))
      .filter((testCase): testCase is TestCase => Boolean(testCase));

    if (isEmpty(loadedEligibleTestCases)) {
      return hasOnlyDraftsSelected;
    }

    return loadedEligibleTestCases.every((testCase) =>
      isManualScenarioEmpty(testCase.manualScenario),
    );
  }, [eligibleIds, hasOnlyDraftsSelected, testCases]);

  const trackBulkOperation = useCallback(
    (elementName: TestCaseBulkOperationElementName) => {
      trackEvent(TEST_CASE_LIBRARY_EVENTS.clickBulkOperation(elementName));
    },
    [trackEvent],
  );

  const onClearSelection = useCallback(() => {
    setSelection((current) =>
      current.scope === selectionScope ? { ...current, rows: EMPTY_SELECTION } : current,
    );
  }, [selectionScope]);

  const notifySkippedDrafts = useCallback(() => {
    if (skippedDrafts.length) {
      dispatch(
        showWarningNotification({
          message: formatMessage(readyOnlyMessages.bulkSkipped, {
            cases: formatSkippedDrafts(skippedDrafts),
          }),
        }),
      );
    }
  }, [dispatch, formatMessage, skippedDrafts]);

  const handleSelectedRows = (rows: SelectedTestCaseRow[]) =>
    setSelection({ scope: selectionScope, rows });

  const folderTitle = useMemo(() => {
    const selectedFolder = folders.find((folder) => String(folder.id) === String(folderId));

    return selectedFolder?.name || formatMessage(COMMON_LOCALE_KEYS.ALL_TEST_CASES_TITLE);
  }, [folderId, folders, formatMessage]);

  const popoverItems: PopoverItem[] = canManageTestCases
    ? [
        {
          label: formatMessage(messages.duplicateToFolder),
          onClick: () => {
            trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.DUPLICATE);
            openBatchDuplicateToFolderModal({
              selectedTestCaseIds: selectedRowIds,
              count: selectedRowIds.length,
              onClearSelection,
            });
          },
        },
        {
          label: formatMessage(messages.changePriority),
          onClick: () => {
            trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.CHANGE_PRIORITY);
            dispatch(
              showModalAction({
                id: CHANGE_PRIORITY_MODAL_KEY,
                data: {
                  priority: 'unspecified',
                  selectedRowIds,
                  onClearSelection,
                },
              }),
            );
          },
        },
        {
          label: formatMessage(messages.editTags),
          onClick: () => {
            trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.EDIT_TAG);
            openBatchEditTagsModal({
              selectedTestCaseIds: selectedRowIds,
              count: selectedRowIds.length,
              onClearSelection,
            });
          },
        },
        {
          label: formatMessage(COMMON_LOCALE_KEYS.DELETE),
          variant: 'destructive',
          onClick: () => {
            trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.DELETE);
            const folderDeltasMap = countBy(selectedRows, (row) => String(row.folderId));

            openBatchDeleteTestCasesModal({
              selectedTestCaseIds: selectedRowIds,
              folderDeltasMap,
              onClearSelection,
            });
          },
        },
      ]
    : [];

  const handleOpenAddToTestPlanModal = useCallback(() => {
    trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.ADD_TO_TEST_PLAN);
    notifySkippedDrafts();
    openAddToTestPlanModal({ selectedTestCaseIds: eligibleIds });
  }, [eligibleIds, notifySkippedDrafts, openAddToTestPlanModal, trackBulkOperation]);

  const handleOpenAddToLaunchModal = useCallback(() => {
    trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.ADD_TO_LAUNCH);
    notifySkippedDrafts();
    openAddToLaunchModal({
      selectedTestCaseIds: eligibleIds,
      onClearSelection,
      isUncoveredTestsCheckboxAvailable: false,
    });
  }, [eligibleIds, notifySkippedDrafts, onClearSelection, openAddToLaunchModal, trackBulkOperation]);

  const handleOpenMoveTestCaseModal = useCallback(() => {
    trackBulkOperation(TEST_CASE_BULK_OPERATION_ELEMENT_NAME.MOVE_TO_FOLDER);

    const sourceFolderDeltasMap = countBy(selectedRows, (row) => String(row.folderId));

    openMoveTestCaseModal({
      selectedTestCaseIds: selectedRowIds,
      sourceFolderDeltasMap,
      onClearSelection,
    });
  }, [trackBulkOperation, selectedRows, openMoveTestCaseModal, selectedRowIds, onClearSelection]);

  const handleOpenAutomationModal = useCallback(() => {
    if (!isBulkAutomationEnabled) return;
    const isMock = !isNativeAutomationSelection && isAutomationDemoEnabled();
    openAutomationModal({
      testCases: automationCandidates,
      ...(isNativeAutomationSelection
        ? {
            expectedProjectKey: projectKey,
            pipelineId: automationPipeline.pipelineId,
            onCiUnavailable: automationPipeline.refresh,
          }
        : isMock && { isMock }),
      onSuccess: ({ accepted }) => {
        const acceptedIds = new Set(accepted);
        setSelection((current) =>
          current.scope === selectionScope
            ? { ...current, rows: current.rows.filter(({ id }) => !acceptedIds.has(id)) }
            : current,
        );
        refetchCurrentTestCases();
      },
    });
  }, [
    automationCandidates,
    automationPipeline,
    isBulkAutomationEnabled,
    isNativeAutomationSelection,
    openAutomationModal,
    projectKey,
    refetchCurrentTestCases,
    selectionScope,
  ]);

  const handleQuickFiltersChange = (value: QuickFiltersValue) => {
    dispatch(updatePagePropertiesAction({ ...value, ...TestCasePageDefaultValues }));
  };

  if (
    shouldShowFolderEmptyState({
      hasAiFilters,
      hasPriorityFilter: Boolean(query?.filterPriorities),
      hasSearchQuery: Boolean(query?.testCasesSearchParams),
      hasTagFilter: Boolean(query?.filterTags),
      hasTestCases: !isEmpty(testCases),
      isAiFactoryEnabled,
      isLoading,
    })
  ) {
    return <FolderEmptyState folderTitle={folderTitle} />;
  }

  return (
    <>
      <div
        className={cx(
          'all-test-cases-page',
          isAnyRowSelected ? 'all-test-cases-page__with-panel' : '',
        )}
      >
        {isAiFactoryEnabled && (
          <QuickFilters
            lifecycle={lifecycle}
            ai={ai}
            iteration={iteration}
            iterationNumber={iterationNumber}
            reviewQueueCount={reviewQueueCount}
            onChange={handleQuickFiltersChange}
          />
        )}
        <TestCaseList
          testCases={testCases}
          isLoading={isLoading}
          selectedRowIds={selectedRowIds}
          selectedRows={selectedRows}
          folderTitle={folderTitle}
          instanceKey={instanceKey}
          handleSelectedRows={handleSelectedRows}
          hasAiFilters={isAiFactoryEnabled && hasAiFilters}
        />
      </div>
      {Boolean(testCasesPageData?.totalElements) && (
        <div className={cx('pagination', isAnyRowSelected ? 'pagination-with-panel' : '')}>
          <Pagination
            pageSize={pageSize}
            activePage={activePage}
            totalItems={testCasesPageData.totalElements}
            totalPages={totalPages}
            pageSizeOptions={ITEMS_PER_PAGE_OPTIONS}
            changePage={setPageNumber}
            changePageSize={setPageSize}
            captions={captions}
          />
        </div>
      )}
      {isAnyRowSelected && (
        <div className={cx('selection')}>
          <Selection selectedCount={selectedRowIds.length} onClearSelection={onClearSelection} />
          <div className={cx('selection-controls')}>
            <PopoverControl items={popoverItems} placement="bottom-end">
              <Button
                variant="ghost"
                adjustWidthOn="content"
                onClick={noop}
                className={cx('selection-controls__more-button')}
              >
                <MeatballMenuIcon />
              </Button>
            </PopoverControl>
            {isAiFactoryEnabled && !hasNativeSelection && canReviewAiTestCases && (
              <BulkApproveButton
                testCaseIds={selectedRowIds}
                onSuccess={() => {
                  onClearSelection();
                  refetchCurrentTestCases();
                }}
              />
            )}
            {renderBulkAutomationAction({
              disabledMessage: formatMessage(automationDisabledMessage),
              isEnabled: isBulkAutomationEnabled,
              isVisible: isBulkAutomationVisible,
              label: formatMessage(automationMessages.automate),
              onClick: handleOpenAutomationModal,
            })}
            <Button variant="ghost" onClick={handleOpenMoveTestCaseModal}>
              {formatMessage(messages.moveToFolder)}
            </Button>
            {isAddToLaunchDisabled ? (
              <Tooltip
                wrapperClassName={cx('tooltip-wrapper')}
                placement="top"
                content={formatMessage(
                  hasOnlyDraftsSelected
                    ? readyOnlyMessages.launchDraftHint
                    : COMMON_LOCALE_KEYS.ADD_TO_LAUNCH_TOOLTIP_TEXT,
                )}
              >
                <Button variant="ghost" disabled data-automation-id="bulk-add-to-launch">
                  {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_LAUNCH)}
                </Button>
              </Tooltip>
            ) : (
              <Button
                variant="ghost"
                onClick={handleOpenAddToLaunchModal}
                data-automation-id="bulk-add-to-launch"
              >
                {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_LAUNCH)}
              </Button>
            )}
            {hasTestPlans && !hasOnlyDraftsSelected ? (
              <Button
                onClick={handleOpenAddToTestPlanModal}
                data-automation-id="bulk-add-to-test-plan"
              >
                {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_TEST_PLAN)}
              </Button>
            ) : (
              <Tooltip
                wrapperClassName={cx('tooltip-wrapper')}
                placement="top"
                content={formatMessage(
                  hasOnlyDraftsSelected
                    ? readyOnlyMessages.testPlanDraftHint
                    : commonMessages.noTestPlanCreated,
                )}
              >
                <Button disabled data-automation-id="bulk-add-to-test-plan">
                  {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_TEST_PLAN)}
                </Button>
              </Tooltip>
            )}
          </div>
        </div>
      )}
    </>
  );
};
