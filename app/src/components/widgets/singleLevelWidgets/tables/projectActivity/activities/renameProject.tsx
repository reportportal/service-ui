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

import type { ReactNode } from 'react';
import { defineMessages, useIntl } from 'react-intl';
import { UPDATE_PROJECT_NAME } from 'common/constants/actionTypes';
import { createClassnames } from 'common/utils/createClassnames';
import type { ProjectActivityItemBase } from './activityShape';
import { getActivityHistory } from './activityShape';
import styles from './common.scss';

const cx = createClassnames(styles);

type RenameProjectActivityItem = ProjectActivityItemBase<typeof UPDATE_PROJECT_NAME>;

const messages = defineMessages({
  renamedProject: {
    id: 'ProjectActivity.renamedProject',
    defaultMessage: 'renamed project from <name>{oldValue}</name> to <name>{newValue}</name>.',
  },
});

const ActivityName = (chunks: ReactNode) => (
  <span className={cx('activity-name')}>{chunks}</span>
);

interface RenameProjectProps {
  activity: RenameProjectActivityItem;
}

export const RenameProject = ({ activity }: RenameProjectProps) => {
  const { formatMessage } = useIntl();
  const historyItem = getActivityHistory(activity).find((item) => item.oldValue && item.newValue);

  if (!historyItem) {
    return null;
  }

  return (
    <>
      <span className={cx('user-name')}>{activity.user}</span>
      {formatMessage(messages.renamedProject, {
        oldValue: historyItem.oldValue,
        newValue: historyItem.newValue,
        name: ActivityName,
      })}
    </>
  );
};
