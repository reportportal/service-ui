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

import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';
import { isEmpty } from 'es-toolkit/compat';
import {
  Button,
  SidePanel,
  ExternalLinkIcon,
  MeatballMenuIcon,
  DurationIcon,
  CopyIcon,
  BubblesLoader,
  RunManualIcon,
} from '@reportportal/ui-kit';
import { VoidFn } from '@reportportal/ui-kit/common';

import {
  TEST_PLANS_PAGE_EVENTS,
  PLACE_TEST_CASE_LIBRARY_SIDE_PANEL,
  ACTION_SOURCE,
} from 'analyticsEvents/testPlansPageEvents';
import { createClassnames, copyToClipboard } from 'common/utils';
import { useOnClickOutside } from 'common/hooks';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { CollapsibleSection } from 'components/collapsibleSection';
import { ExpandedTextSection } from 'components/fields/expandedTextSection';
import { FolderBreadcrumbs } from 'components/folderBreadcrumbs';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { PopoverControl } from 'pages/common/popoverControl';
import { PriorityIcon } from 'pages/inside/common/priorityIcon';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { commonMessages } from 'pages/inside/common/common-messages';
import {
  TEST_CASE_LIBRARY_PAGE,
  urlOrganizationAndProjectSelector,
  locationSelector,
} from 'controllers/pages';
import { ProjectDetails } from 'pages/organization/constants';
import { RequirementsList } from 'pages/inside/common/requirementsList/requirementsList';
import { Scenario } from 'pages/inside/common/testCaseList/testCaseSidePanel/scenario';
import { AdaptiveTagList } from 'pages/inside/productVersionPage/linkedTestCasesTab/tagList';
import type { TestPlanDto } from 'controllers/testPlan/types';
import { ExtendedTestCase } from 'types/testCase';
import { formatDuration, openRouteInNewTab } from 'pages/inside/common/testCaseList/utils';
import { checkScenario } from 'pages/inside/testCaseLibraryPage/testCaseDetailsPage/utils';

import { useRemoveTestCasesFromTestPlanModal } from '../testPlanModals';
import { useAddTestCasesToLaunchModal } from '../testPlanDetailsPage/testPlanFolders/allTestCasesPage/addTestCasesToLaunchModal';
import { messages } from './messages';
import { CoverStatusCard } from './coverStatusCard';
import { ExecutionStatusCard } from './executionStatusCard';
import { useTestCaseDetails } from './useTestCaseDetails';
import { useQuickRun } from './useQuickRun';
import { QUICK_RUN_STATE, getExecutionsWithResult } from './quickRunUtils';

import styles from './testPlanSidePanel.scss';

const cx = createClassnames(styles);

const QUICK_RUN_LABELS = {
  [QUICK_RUN_STATE.QUICK_RUN]: messages.quickRun,
  [QUICK_RUN_STATE.CONTINUE_TESTING]: messages.continueTesting,
  [QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH]: messages.openInQuickLaunch,
};

interface TestPlanSidePanelProps {
  testPlan: TestPlanDto | ExtendedTestCase | null;
  isVisible: boolean;
  onClose: VoidFn;
}

export const TestPlanSidePanel = memo(
  ({ testPlan, isVisible, onClose }: TestPlanSidePanelProps) => {
    const { formatMessage } = useIntl();
    const { trackEvent } = useTracking();
    const sidePanelRef = useRef<HTMLDivElement>(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { canManageTestCases, canCreateManualLaunch, canManageExecutions } = useUserPermissions();
    const { organizationSlug, projectSlug } = useSelector(
      urlOrganizationAndProjectSelector,
    ) as ProjectDetails;

    const location = useSelector(locationSelector);
    const testPlanId = location.payload?.testPlanId ? Number(location.payload.testPlanId) : null;

    const { testCaseDetails, isLoading, isFailed, isManualCovered } = useTestCaseDetails({
      testCaseId: testPlan?.id ?? null,
      testPlanId,
    });
    const { openModal: openRemoveTestCasesModal } = useRemoveTestCasesFromTestPlanModal();
    const {
      state: quickRunState,
      isRunning: isQuickRunRunning,
      runQuickRun,
    } = useQuickRun({
      testPlanId,
      testCaseId: testPlan?.id,
      executions: testCaseDetails?.executions,
    });

    const selectedTestCaseIds = testPlan?.id ? [testPlan.id] : [];
    const testCasesForLaunch = testCaseDetails ? [testCaseDetails] : [];
    const testPlanIdString = testPlanId ? String(testPlanId) : '';

    const { openModal: openAddToLaunchModal } = useAddTestCasesToLaunchModal({
      selectedRowsIds: selectedTestCaseIds,
      testCases: testCasesForLaunch,
      testPlanId: testPlanIdString,
      source: ACTION_SOURCE.SINGLE,
      place: PLACE_TEST_CASE_LIBRARY_SIDE_PANEL,
    });

    const folderId = testCaseDetails?.testFolder?.id;

    useOnClickOutside(sidePanelRef, onClose);

    // Close instead of staying hidden, so a click on the same row loads the details again.
    useEffect(() => {
      if (isFailed) {
        onClose();
      }
    }, [isFailed, onClose]);

    if (!testPlan || isFailed) {
      return null;
    }

    const isDetailsLoading = isLoading || !testCaseDetails;
    const testCaseBusinessId = testCaseDetails?.displayId;

    const handleRemoveFromTestPlan = () => {
      openRemoveTestCasesModal({
        selectedTestCaseIds: [testPlan.id],
        testCaseName: testCaseDetails?.name,
        onClearSelection: () => {
          onClose();
        },
        source: ACTION_SOURCE.SINGLE,
      });
      setIsMenuOpen(false);
    };

    const handleOpenInLibraryClick = () => {
      trackEvent(TEST_PLANS_PAGE_EVENTS.CLICK_OPEN_TEST_CASE_IN_LIBRARY);
      openRouteInNewTab({
        type: TEST_CASE_LIBRARY_PAGE,
        payload: {
          organizationSlug,
          projectSlug,
          testCasePageRoute: `test-cases/${testPlan.id}`,
        },
      });
    };

    const isScenarioEmpty = checkScenario(testCaseDetails?.manualScenario);
    const isAddToLaunchDisabled = isScenarioEmpty || !testPlanId;
    // Editors only, and only from a Test Plan
    const canQuickRun = canCreateManualLaunch && canManageExecutions && Boolean(testPlanId);
    const isQuickRunDisabled =
      isQuickRunRunning ||
      !testCaseDetails ||
      (quickRunState === QUICK_RUN_STATE.QUICK_RUN && isScenarioEmpty);
    const executionsWithResult = getExecutionsWithResult(testCaseDetails?.executions);

    const handleAddToLaunchClick = () => {
      trackEvent(
        TEST_PLANS_PAGE_EVENTS.clickStartAddToLaunch(PLACE_TEST_CASE_LIBRARY_SIDE_PANEL),
      );
      openAddToLaunchModal();
    };

    const menuItems = [];

    if (testPlanId && canManageTestCases && testCaseDetails) {
      menuItems.push({
        label: formatMessage(messages.removeFromTestPlan),
        onClick: handleRemoveFromTestPlan,
        variant: 'danger' as const,
      });
    }

    const handleCopyId = () => {
      copyToClipboard(testCaseBusinessId).catch((error) => {
        console.error('Failed to copy ID:', error);
      });
    };

    const headerComponent = (
      <div className={cx('header-title-wrapper')}>
        <PriorityIcon
          priority={testCaseDetails?.priority}
          className={cx('priority-icon')}
          withTooltip
        />
        <span className={cx('header-title')} title={testPlan.name}>
          {testPlan.name}
        </span>
      </div>
    );

    const duration = testCaseDetails?.lastExecution?.duration
      ? formatDuration(testCaseDetails.lastExecution.duration)
      : '';

    const descriptionComponent = (
      <div className={cx('description-wrapper')}>
        <div className={cx('folder-breadcrumbs')}>
          <FolderBreadcrumbs
            folderId={folderId}
            instanceKey={TMS_INSTANCE_KEY.TEST_PLAN}
            testPlanId={testPlanId || undefined}
            onNavigate={onClose}
          />
        </div>
        <div className={cx('meta-row')}>
          <div className={cx('meta-item-row', 'id-row')}>
            <span className={cx('meta-label')}>{formatMessage(messages.id)}:</span>
            <span className={cx('meta-value')}>{testCaseBusinessId}</span>
            <button
              type="button"
              className={cx('copy-button')}
              onClick={handleCopyId}
              aria-label="Copy ID"
            >
              <CopyIcon />
            </button>
          </div>
          {duration && (
            <div className={cx('meta-item-row')}>
              <DurationIcon />
              <span className={cx('meta-value')}>{duration}</span>
            </div>
          )}
        </div>
      </div>
    );

    const contentComponent = (
      <div className={cx('content')}>
        <CoverStatusCard isManualCovered={isManualCovered} />
        <CollapsibleSection
          title={formatMessage(messages.executionsInLaunchesTitle)}
          defaultMessage={formatMessage(commonMessages.noExecutions)}
        >
          {!isEmpty(executionsWithResult) && (
            <ExecutionStatusCard executions={executionsWithResult} />
          )}
        </CollapsibleSection>
        <CollapsibleSection
          title={formatMessage(commonMessages.tags)}
          defaultMessage={formatMessage(commonMessages.noTagsAdded)}
        >
          {!isEmpty(testCaseDetails?.attributes) && (
            <AdaptiveTagList
              tags={testCaseDetails.attributes.map(({ key }) => key)}
              isShowAllView
            />
          )}
        </CollapsibleSection>
        <CollapsibleSection
          title={formatMessage(commonMessages.description)}
          defaultMessage={formatMessage(commonMessages.descriptionNotSpecified)}
        >
          {!isEmpty(testCaseDetails?.description) && (
            <ExpandedTextSection text={testCaseDetails.description} defaultVisibleLines={4} />
          )}
        </CollapsibleSection>
        <CollapsibleSection
          title={formatMessage(commonMessages.requirements)}
          defaultMessage={formatMessage(commonMessages.requirementsAreNotSpecified)}
        >
          {!isEmpty(testCaseDetails?.manualScenario?.requirements) && (
            <RequirementsList items={testCaseDetails.manualScenario.requirements} />
          )}
        </CollapsibleSection>
        <CollapsibleSection
          title={formatMessage(messages.manualScenarioTitle)}
          defaultMessage={formatMessage(messages.noManualScenario)}
        >
          {!isEmpty(testCaseDetails?.manualScenario) && (
            <Scenario scenario={testCaseDetails.manualScenario} />
          )}
        </CollapsibleSection>
      </div>
    );

    const footerComponent = (
      <div className={cx('footer')}>
        {!isEmpty(menuItems) && (
          <PopoverControl
            items={menuItems}
            placement="top"
            isOpened={isMenuOpen}
            setIsOpened={setIsMenuOpen}
          >
            <Button
              variant="ghost"
              className={cx('action-button', 'menu-button')}
              data-automation-id="test-plan-more-actions"
              aria-label={formatMessage(commonMessages.moreActions)}
            >
              <MeatballMenuIcon />
            </Button>
          </PopoverControl>
        )}
        <div className={cx('footer-right-actions')}>
          <Button
            variant="ghost"
            className={cx('action-button')}
            onClick={handleOpenInLibraryClick}
            data-automation-id="test-plan-open-in-library"
          >
            {formatMessage(messages.openInLibrary)}
            <ExternalLinkIcon />
          </Button>
          {canCreateManualLaunch && (
            <Button
              variant="ghost"
              className={cx('action-button')}
              onClick={handleAddToLaunchClick}
              data-automation-id="test-plan-add-to-launch"
              disabled={isAddToLaunchDisabled}
            >
              {formatMessage(COMMON_LOCALE_KEYS.ADD_TO_LAUNCH)}
            </Button>
          )}
          {canQuickRun && (
            <Button
              variant="primary"
              className={cx('action-button')}
              onClick={runQuickRun}
              data-automation-id="test-plan-quick-run"
              disabled={isQuickRunDisabled}
            >
              {formatMessage(QUICK_RUN_LABELS[quickRunState])}
              {quickRunState !== QUICK_RUN_STATE.OPEN_IN_QUICK_LAUNCH && <RunManualIcon />}
            </Button>
          )}
        </div>
      </div>
    );

    return createPortal(
      <div ref={sidePanelRef}>
        <SidePanel
          className={cx('test-plan-side-panel')}
          headerComponent={headerComponent}
          descriptionComponent={isDetailsLoading ? <BubblesLoader /> : descriptionComponent}
          contentComponent={isDetailsLoading ? <BubblesLoader /> : contentComponent}
          footerComponent={footerComponent}
          isOpen={isVisible}
          onClose={onClose}
          closeButtonAriaLabel={formatMessage(commonMessages.closePanel)}
          side="right"
        />
      </div>,
      document.body,
    );
  },
);
