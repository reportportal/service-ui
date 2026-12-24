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

import { Dispatch, SetStateAction, useMemo, KeyboardEvent, useCallback, MouseEvent } from 'react';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';
import Parser from 'html-react-parser';
import Link from 'redux-first-router-link';
import { Tooltip } from '@reportportal/ui-kit';
import { RowData } from '@reportportal/ui-kit/components/table/types';

import { AbsRelTime } from 'components/main/absRelTime';
import { createClassnames } from 'common/utils';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { RETENTION_POLICY } from 'common/constants/retentionPolicy';
import StarIcon from 'common/img/star-inline.svg';
import { isEnterOrSpaceKey } from 'common/utils/helperUtils/eventUtils';
import { MANUAL_LAUNCH_DETAILS_PAGE } from 'controllers/pages';
import { getNotExecutedCount } from 'controllers/manualLaunch';
import { useProjectDetails } from 'hooks/useTypedSelector';
import {
  MANUAL_LAUNCHES_PAGE_EVENTS,
  MANUAL_LAUNCHES_PLACE,
} from 'components/main/analytics/events/ga4Events/manualLaunchesPageEvents';

import { messages as retentionPolicyMessages } from '../../../retentionPolicyModal/messages';
import { TestRunButton } from '../../testRunButton/testRunButton';
import { LaunchStatusBar, hasLaunchStatusBar } from '../../launchStatusTooltip';
import { ManualTestCase } from '../../../types';
import { useOpenNotExecutedExecutions } from '../../../useOpenNotExecutedExecutions';

import styles from '../../manualLaunchesList.scss';

const cx = createClassnames(styles);

export const useManualLaunchesTableData = (
  data: ManualTestCase[],
  selectedLaunchId: number | null,
  setSelectedLaunchId: Dispatch<SetStateAction<number | null>>,
): RowData[] => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const { organizationSlug, projectSlug } = useProjectDetails();

  const getLaunchDetailsLink = useCallback(
    (id: number) => ({
      type: MANUAL_LAUNCH_DETAILS_PAGE,
      payload: { organizationSlug, projectSlug, launchId: id.toString() },
    }),
    [organizationSlug, projectSlug],
  );

  const handleLaunchNameClick = useCallback(
    (event: MouseEvent) => {
      event.stopPropagation();
      trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_DETAILS);
    },
    [trackEvent],
  );

  const openNotExecutedExecutions = useOpenNotExecutedExecutions();

  const openLaunchSidebar = useCallback(
    (id: number) => {
      if (selectedLaunchId !== id) {
        trackEvent(MANUAL_LAUNCHES_PAGE_EVENTS.CLICK_OPEN_LAUNCH_SIDEBAR);
      }
      setSelectedLaunchId(id);
    },
    [trackEvent, setSelectedLaunchId, selectedLaunchId],
  );

  const getHandlers = useCallback(
    ({ id, handler }: { id: number; handler: (id: number) => void }) => ({
      onClick: (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();

        handler(id);
      },
      onKeyDown: (event: KeyboardEvent) => {
        if (isEnterOrSpaceKey(event)) {
          event.preventDefault();

          handler(id);
        }
      },
    }),
    [],
  );

  return useMemo(
    () =>
      data.map(
        ({
          name,
          id,
          displayId,
          startTime,
          totalTests,
          failedTests,
          skippedTests,
          testsToRun,
          successTests,
          inProgressTests,
          retentionPolicy,
          quickLaunch,
        }) => {
          const isSelected = id === selectedLaunchId;
          const statusCounts = {
            totalTests,
            successTests,
            failedTests,
            skippedTests,
            inProgressTests,
            testsToRun,
          };
          const notExecutedTests = getNotExecutedCount({
            toRun: testsToRun,
            inProgress: inProgressTests,
          });

          const openSidePanelHandlers = getHandlers({
            id,
            handler: openLaunchSidebar,
          });

          const baseCellProps = {
            role: 'button' as const,
            tabIndex: 0,
            className: cx('cell-content', { selected: isSelected }),
          };

          return {
            id,
            count: {
              content: displayId,
              component: (
                <div {...baseCellProps} {...openSidePanelHandlers}>
                  <span className={cx('manual-launches-list-table-cell-launch-id')}>
                    {displayId}
                  </span>
                </div>
              ),
            },
            name: {
              content: name,
              // only the name text is the link; the rest of the cell opens the side panel
              component: (
                <div
                  {...baseCellProps}
                  className={cx(baseCellProps.className, 'manual-launches-list-table__name-cell')}
                  onClick={openSidePanelHandlers.onClick}
                  onKeyDown={(event) => {
                    // Enter on the link opens the launch, not the side panel
                    if (event.target === event.currentTarget) {
                      openSidePanelHandlers.onKeyDown(event);
                    }
                  }}
                >
                  <Link
                    to={getLaunchDetailsLink(id)}
                    className={cx('manual-launches-list-table__name-link')}
                    title={name}
                    onClick={handleLaunchNameClick}
                  >
                    {name}
                  </Link>
                  {retentionPolicy === RETENTION_POLICY.IMPORTANT && (
                    <Tooltip
                      content={formatMessage(retentionPolicyMessages.importantLaunchTooltip)}
                      placement="top"
                      wrapperClassName={cx('manual-launches-list-table-cell-star')}
                      // the star adds no tab stop to the cell
                      wrapperTabIndex={-1}
                    >
                      <i className={cx('manual-launches-list-table-cell-star-icon')}>
                        <span aria-hidden="true">{Parser(StarIcon)}</span>
                        <span className={cx('manual-launches-list-table-cell-star-label')}>
                          {formatMessage(retentionPolicyMessages.importantLaunchLabel)}
                        </span>
                      </i>
                    </Tooltip>
                  )}
                </div>
              ),
            },
            startTime: {
              content: startTime,
              component: (
                <div className={cx('cell-content', { selected: isSelected })}>
                  {startTime ? (
                    <AbsRelTime
                      startTime={startTime}
                      customClass={cx('manual-launches-list-table-cell-time')}
                    />
                  ) : (
                    <span aria-label={formatMessage(COMMON_LOCALE_KEYS.NOT_APPLICABLE)}>
                      {formatMessage(COMMON_LOCALE_KEYS.NOT_APPLICABLE)}
                    </span>
                  )}
                </div>
              ),
            },
            totalTests: {
              content: totalTests,
              component: (
                <div {...baseCellProps} {...openSidePanelHandlers}>
                  {totalTests}
                </div>
              ),
            },
            testRunStatus: {
              content: testsToRun,
              // the bar is the tab stop; click and Enter bubble up to the cell
              component: hasLaunchStatusBar(statusCounts) ? (
                <div className={baseCellProps.className} {...openSidePanelHandlers}>
                  <LaunchStatusBar
                    counts={statusCounts}
                    className={cx('manual-launches-list-table-cell-status')}
                  />
                </div>
              ) : (
                <div {...baseCellProps} {...openSidePanelHandlers} />
              ),
            },
            failedTests: {
              content: failedTests,
              component: (
                <div {...baseCellProps} {...openSidePanelHandlers}>
                  <span className={cx('manual-launches-list-table-cell-failed-tests')}>
                    {failedTests}
                  </span>
                </div>
              ),
            },
            testsToRun: {
              content: notExecutedTests,
              component: (
                <TestRunButton
                  count={notExecutedTests}
                  onClick={() => openNotExecutedExecutions(id)}
                  onTrackClick={() =>
                    trackEvent(
                      MANUAL_LAUNCHES_PAGE_EVENTS.clickShowToRun(
                        MANUAL_LAUNCHES_PLACE.MANUAL_LAUNCHES_LIST,
                      ),
                    )
                  }
                />
              ),
            },
            metaData: { id, name, displayId, retentionPolicy, quickLaunch },
          };
        },
      ),
    [
      data,
      selectedLaunchId,
      getHandlers,
      getLaunchDetailsLink,
      handleLaunchNameClick,
      openNotExecutedExecutions,
      openLaunchSidebar,
      formatMessage,
      trackEvent,
    ],
  );
};
