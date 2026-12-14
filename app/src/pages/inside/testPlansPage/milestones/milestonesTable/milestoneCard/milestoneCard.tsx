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

import { useCallback, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';
import { isEmpty } from 'es-toolkit/compat';
import { Button, ChevronDownDropdownIcon, PlusIcon } from '@reportportal/ui-kit';

import { MILESTONES_PAGE_EVENTS, PLACE_TP_ROW } from 'analyticsEvents/milestonesPageEvents';
import { createClassnames } from 'common/utils';
import { MilestoneStatus, filterMilestoneTestPlansBySearch } from 'controllers/milestone';
import { highlightText } from 'common/utils/textHighlight';
import { useUserPermissions } from 'hooks/useUserPermissions';

import { formatIsoDateShortDashed } from '../../milestoneDateUtils';
import { normalizeMilestoneStatus } from '../../milestoneStatus';
import {
  aggregateMilestoneCoverage,
  getMilestoneDeadline,
  getNextMilestoneTestPlansSort,
  MILESTONE_TEST_PLANS_PREVIEW_COUNT,
  milestoneTestPlansAsTestPlanDtos,
  sortMilestoneTestPlans,
  type MilestoneTestPlansSort,
  type MilestoneTestPlansSortKey,
} from '../milestoneUtils';
import { MilestoneCardActionsMenu } from './milestoneCardActionsMenu';
import { MilestoneCardStatusButton } from './milestoneCardStatusButton';
import { MilestoneTypeIcon } from '../milestoneTypeIcon';
import { TestPlansTable } from '../../../testPlansTable';
import { useCreateTestPlanModal } from '../../../testPlanModals';
import { messages } from '../messages';

import type { MilestoneCardProps } from './types';

import styles from './milestoneCard.scss';

const cx = createClassnames(styles);

const NO_DATE = '—';
const SORTABLE_TEST_PLAN_COLUMNS: MilestoneTestPlansSortKey[] = ['testPlanName', 'coverage'];

export const MilestoneCard = ({
  milestone,
  onEditMilestone,
  onDuplicateMilestone,
  onDeleteMilestone,
  onChangeMilestoneStatus,
  searchQuery = '',
  isExpandedWithoutSearch,
  onExpandedWithoutSearchChange,
}: MilestoneCardProps) => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const isSearchActive = Boolean(searchQuery.trim());
  // Unfinished Milestones open expanded until the user toggles them.
  const expandedWithoutSearch =
    isExpandedWithoutSearch ??
    normalizeMilestoneStatus(milestone.status) !== String(MilestoneStatus.COMPLETED);
  // Search results are shown expanded, so the matching Test Plans are visible.
  // Without a search the card keeps the state the user gave it before the search.
  const [expanded, setExpanded] = useState(isSearchActive || expandedWithoutSearch);
  const [prevSearchQuery, setPrevSearchQuery] = useState(searchQuery);
  const [showAllTestPlans, setShowAllTestPlans] = useState(false);
  const [testPlansSort, setTestPlansSort] = useState<MilestoneTestPlansSort | null>(null);

  if (searchQuery !== prevSearchQuery) {
    setPrevSearchQuery(searchQuery);
    setExpanded(isSearchActive || expandedWithoutSearch);
  }
  const { canManageTestPlans } = useUserPermissions();
  const { openModal: openCreateTestPlanModal } = useCreateTestPlanModal();
  const handleMenuCreateTestPlan = useCallback(
    (m: MilestoneCardProps['milestone']) => openCreateTestPlanModal({ milestoneId: m.id }),
    [openCreateTestPlanModal],
  );
  const { coveredPct, plansCount } = aggregateMilestoneCoverage(milestone);
  const deadline = getMilestoneDeadline(milestone);
  const deadlineModifiers = {
    'milestone-card__metric_warning': deadline.state === 'warning',
    'milestone-card__metric_overdue': deadline.state === 'overdue',
  };

  const dateRange = `${formatIsoDateShortDashed(milestone.startDate) || NO_DATE} — ${formatIsoDateShortDashed(milestone.endDate) || NO_DATE}`;

  const testPlanRows = useMemo(
    () =>
      sortMilestoneTestPlans(
        milestoneTestPlansAsTestPlanDtos(
          filterMilestoneTestPlansBySearch(milestone, searchQuery),
          milestone.id,
        ),
        testPlansSort,
      ),
    [milestone, searchQuery, testPlansSort],
  );
  const hasHiddenTestPlans = testPlanRows.length > MILESTONE_TEST_PLANS_PREVIEW_COUNT;
  const visibleTestPlanRows = useMemo(
    () =>
      showAllTestPlans ? testPlanRows : testPlanRows.slice(0, MILESTONE_TEST_PLANS_PREVIEW_COUNT),
    [showAllTestPlans, testPlanRows],
  );

  const handleChangeTestPlansSort = (sortConfig?: { key: string }) => {
    if (sortConfig) {
      setTestPlansSort((current) =>
        getNextMilestoneTestPlansSort(current, sortConfig.key as MilestoneTestPlansSortKey),
      );
    }
  };

  const toggleExpanded = () => {
    const isExpanded = !expanded;

    if (isExpanded) {
      trackEvent(MILESTONES_PAGE_EVENTS.CLICK_MILESTONE_ROW_EXPAND);
    }
    setExpanded(isExpanded);

    if (!isSearchActive) {
      onExpandedWithoutSearchChange?.(milestone.id, isExpanded);
    }
  };

  const handleEmptyStateCreateTestPlan = () => {
    trackEvent(MILESTONES_PAGE_EVENTS.CLICK_CREATE_TEST_PLAN_EMPTY);
    openCreateTestPlanModal({ milestoneId: milestone.id });
  };

  const handleFooterCreateTestPlan = () => {
    trackEvent(MILESTONES_PAGE_EVENTS.CLICK_CREATE_TEST_PLAN_EMPTY);
    openCreateTestPlanModal({ milestoneId: milestone.id });
  };

  return (
    <div className={cx('milestone-card__group')}>
      <div className={cx('milestone-card')}>
        <div className={cx('milestone-card__header')}>
          <button
            type="button"
            className={cx('milestone-card__header-toggle')}
            onClick={toggleExpanded}
            aria-expanded={expanded}
            aria-label={formatMessage(messages.expandMilestone, { name: milestone.name })}
          >
            <span
              className={cx('milestone-card__chevron', {
                'milestone-card__chevron_open': expanded,
              })}
            >
              <ChevronDownDropdownIcon />
            </span>
            <MilestoneTypeIcon type={milestone.type} />
            <div className={cx('milestone-card__title-block')}>
              <div className={cx('milestone-card__name')} title={milestone.name}>
                {highlightText(milestone.name, searchQuery, cx('milestone-card__name-highlight'))}
              </div>
              <div className={cx('milestone-card__dates')}>{dateRange}</div>
            </div>
            <div className={cx('milestone-card__metrics')}>
              <div className={cx('milestone-card__metric')}>
                <span className={cx('milestone-card__metric-value')}>{coveredPct}%</span>
                <span className={cx('milestone-card__metric-label')}>
                  {formatMessage(messages.coveredLabel)}
                </span>
              </div>
              <div className={cx('milestone-card__metric', deadlineModifiers)}>
                <span className={cx('milestone-card__metric-value')}>
                  {deadline.days ?? NO_DATE}
                </span>
                <span className={cx('milestone-card__metric-label')}>
                  {formatMessage(
                    deadline.state === 'overdue'
                      ? messages.daysOverdueLabel
                      : messages.daysLeftLabel,
                  )}
                </span>
              </div>
              <div className={cx('milestone-card__metric')}>
                <span
                  className={cx('milestone-card__metric-value', {
                    'milestone-card__metric-value_alert': plansCount <= 0,
                  })}
                >
                  {plansCount}
                </span>
                <span className={cx('milestone-card__metric-label')}>
                  {formatMessage(messages.plansLabel)}
                </span>
              </div>
            </div>
          </button>
          <div className={cx('milestone-card__header-actions')}>
            <MilestoneCardStatusButton
              onChangeMilestoneStatus={onChangeMilestoneStatus}
              milestone={milestone}
            />
            <MilestoneCardActionsMenu
              milestone={milestone}
              onEditMilestone={onEditMilestone}
              onDuplicateMilestone={onDuplicateMilestone}
              onDeleteMilestone={onDeleteMilestone}
              onCreateTestPlan={canManageTestPlans ? handleMenuCreateTestPlan : undefined}
            />
          </div>
        </div>
      </div>
      {expanded && (
        <div
          className={cx('milestone-card__drawer', {
            'milestone-card__drawer_empty': isEmpty(testPlanRows),
          })}
        >
          {isEmpty(testPlanRows) ? (
            <div className={cx('milestone-card__test-plans-empty-bar-wrap')}>
              <div className={cx('milestone-card__test-plans-empty-bar')}>
                <p className={cx('milestone-card__test-plans-empty-text')}>
                  {formatMessage(messages.noTestPlansInMilestone)}
                </p>
                {canManageTestPlans && (
                  <Button variant="primary" onClick={handleEmptyStateCreateTestPlan}>
                    {formatMessage(messages.createTestPlanUnderMilestone)}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className={cx('milestone-card__test-plans')}>
                <TestPlansTable
                  testPlans={visibleTestPlanRows}
                  isLoading={false}
                  showTestPlanBusinessId={false}
                  analyticsPlace={PLACE_TP_ROW}
                  sortableColumns={SORTABLE_TEST_PLAN_COLUMNS}
                  sorting={testPlansSort}
                  onChangeSorting={handleChangeTestPlansSort}
                  highlightQuery={searchQuery}
                />
              </div>
              {(hasHiddenTestPlans || canManageTestPlans) && (
                <div className={cx('milestone-card__test-plans-footer')}>
                  {hasHiddenTestPlans && (
                    <Button
                      variant="text"
                      adjustWidthOn="content"
                      data-automation-id="milestoneShowAllTestPlans"
                      onClick={() => setShowAllTestPlans((isShown) => !isShown)}
                    >
                      {showAllTestPlans
                        ? formatMessage(messages.showLessTestPlans)
                        : formatMessage(messages.showAllTestPlans, { count: testPlanRows.length })}
                    </Button>
                  )}
                  {canManageTestPlans && (
                    <Button
                      variant="text"
                      adjustWidthOn="content"
                      icon={<PlusIcon />}
                      className={cx('milestone-card__create-test-plan')}
                      onClick={handleFooterCreateTestPlan}
                    >
                      {formatMessage(messages.createTestPlanUnderMilestone)}
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
