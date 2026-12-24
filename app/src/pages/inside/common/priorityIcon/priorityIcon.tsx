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

import {
  PriorityBlockerIcon,
  PriorityCriticalIcon,
  PriorityHighIcon,
  PriorityMediumIcon,
  PriorityLowIcon,
  PriorityUnspecifiedIcon,
  Tooltip,
} from '@reportportal/ui-kit';
import { useIntl } from 'react-intl';

import { OVERLAY_PANEL_Z_INDEX } from 'common/constants/zIndex';
import { createClassnames } from 'common/utils';

import { messages as priorityMessages } from 'pages/inside/testCaseLibraryPage/createTestCaseModal/basicInformation/messages';
import type { TestCasePriority } from 'types/testCase';

import styles from './priorityIcon.scss';

const cx = createClassnames(styles);

// the icon is also shown in side panels, the tooltip has to be drawn above them
const TOOLTIP_Z_INDEX = OVERLAY_PANEL_Z_INDEX + 1;

interface PriorityIconProps {
  priority: TestCasePriority;
  className?: string;
  withTooltip?: boolean;
}

const iconMap = {
  blocker: <PriorityBlockerIcon />,
  critical: <PriorityCriticalIcon />,
  high: <PriorityHighIcon />,
  medium: <PriorityMediumIcon />,
  low: <PriorityLowIcon />,
  unspecified: <PriorityUnspecifiedIcon />,
} as const;

const priorityLabels = {
  blocker: priorityMessages.priorityBlocker,
  critical: priorityMessages.priorityCritical,
  high: priorityMessages.priorityHigh,
  medium: priorityMessages.priorityMedium,
  low: priorityMessages.priorityLow,
  unspecified: priorityMessages.priorityUnspecified,
} as const satisfies Record<TestCasePriority, unknown>;

const getPriorityKey = (priority: TestCasePriority): TestCasePriority => {
  const key = priority?.toLowerCase() as TestCasePriority;

  return key in iconMap ? key : 'unspecified';
};

const PriorityIconWithTooltip = ({
  priority,
  className,
}: {
  priority: TestCasePriority;
  className?: string;
}) => {
  const { formatMessage } = useIntl();
  const priorityName = formatMessage(priorityLabels[priority]);

  return (
    <Tooltip
      content={priorityName}
      placement="top"
      zIndex={TOOLTIP_Z_INDEX}
      // the priority name is one short word: the tooltip takes the width of the text, centered over the icon
      dynamicWidth
      minWidth={0}
      contentClassName={cx('priority-icon__tooltip')}
      wrapperClassName={cx('priority-icon', 'priority-icon--with-tooltip', className)}
      // the icon is not a tab stop: it may sit inside a button or a link
      wrapperTabIndex={-1}
      // a screen reader reads the priority name instead of the tooltip
      wrapperRole="img"
      wrapperAriaLabel={priorityName}
      // the table cells and side panels clip anything drawn outside them
      portalRoot={document.getElementById('tooltip-root') ?? undefined}
    >
      {iconMap[priority]}
    </Tooltip>
  );
};

export const PriorityIcon = ({ priority, className, withTooltip = false }: PriorityIconProps) => {
  const priorityKey = getPriorityKey(priority);

  if (withTooltip) {
    return <PriorityIconWithTooltip priority={priorityKey} className={className} />;
  }

  return <div className={cx('priority-icon', className)}>{iconMap[priorityKey]}</div>;
};
