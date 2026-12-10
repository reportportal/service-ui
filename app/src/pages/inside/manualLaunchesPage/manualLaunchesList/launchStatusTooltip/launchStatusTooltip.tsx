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

import { useIntl } from 'react-intl';
import { Tooltip } from '@reportportal/ui-kit';

import { SegmentStatus, SegmentedStatusBar } from 'components/statusBar';
import { createClassnames } from 'common/utils';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';

import { ExecutionStatusBadge } from '../../executionStatusBadge';
import { messages } from '../../messages';
import { getLaunchStatusSummary, type LaunchStatusCounts } from './utils';

import styles from './launchStatusTooltip.scss';

const cx = createClassnames(styles);

interface LaunchStatusBarProps {
  counts: LaunchStatusCounts;
  className?: string;
}

/**
 * The progress bar of a launch with a tooltip of its status counts, centred above the whole bar.
 * The tooltip wrapper is the only tab stop: keyboard focus on the bar shows the tooltip too.
 */
export const LaunchStatusBar = ({ counts, className }: LaunchStatusBarProps) => {
  const { formatMessage } = useIntl();
  const { total, notExecuted, shares } = getLaunchStatusSummary(counts);

  const content = (
    <div className={cx('launch-status-tooltip')}>
      <div className={cx('row')}>
        <span className={cx('label')}>{formatMessage(COMMON_LOCALE_KEYS.TOTAL)}</span>
        <span className={cx('count')}>{total}</span>
      </div>
      {notExecuted > 0 && (
        <div className={cx('row')}>
          <span className={cx('label')}>{formatMessage(messages.notExecutedColumn)}</span>
          <span className={cx('count')}>{notExecuted}</span>
        </div>
      )}
      {shares.map(({ status, count, percent }) => (
        <div key={status} className={cx('row')}>
          <ExecutionStatusBadge status={status} className={cx('label')} />
          <span className={cx('percent')}>{`${percent}%`}</span>
          <span className={cx('count')}>{count}</span>
        </div>
      ))}
    </div>
  );

  return (
    <Tooltip
      content={content}
      placement="top"
      dynamicWidth
      wrapperClassName={cx('launch-status-bar')}
    >
      <SegmentedStatusBar
        data={[
          { status: SegmentStatus.Passed, value: counts.successTests ?? 0 },
          { status: SegmentStatus.Failed, value: counts.failedTests ?? 0 },
          { status: SegmentStatus.Skipped, value: counts.skippedTests ?? 0 },
          { status: SegmentStatus.InProgress, value: counts.inProgressTests ?? 0 },
          { status: SegmentStatus.ToRun, value: counts.testsToRun ?? 0 },
        ]}
        className={className}
      />
    </Tooltip>
  );
};
