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

import { createClassnames } from 'common/utils';
import { AbsRelTime } from 'components/main/absRelTime';
import { IMAGE_REQUEST_GROUP } from 'components/main/image/imageRequestGroups';
import { useProjectUsersFullNames } from 'hooks/useProjectUsersFullNames';
import { UserAvatar, avatarCache } from 'pages/inside/common/userAvatar';

import styles from './projectActivity.scss';

const cx = createClassnames(styles);

interface Activity {
  id: number;
  userId?: number;
  user?: string;
  lastModified: string;
}

interface ActivityDay<T> {
  day: number;
  dayTitle: string;
  items: T[];
}

interface ActivityDaysProps<T> {
  days: ActivityDay<T>[];
  // a row is skipped when there is nothing to say about the activity
  renderAction: (activity: T) => ReactNode;
}

export const ActivityDays = <T extends Activity>({ days, renderAction }: ActivityDaysProps<T>) => {
  const fullNames = useProjectUsersFullNames(
    days.flatMap(({ items }) => items.map(({ user }) => user)),
  );

  return (
    <>
      {days.map(({ day, dayTitle, items }) => (
        <div className={cx('day')} key={day}>
          <p className={cx('day-title')}>{dayTitle}</p>
          {items.map((activity) => {
            const action = renderAction(activity);
            const { id, userId, user, lastModified } = activity;

            return (
              action && (
                <div className={cx('row-content')} key={id}>
                  <UserAvatar
                    className={cx('avatar-wrapper')}
                    userId={userId}
                    userName={(userId && fullNames[userId]) || user}
                    thumbnail
                    lazy
                    requestGroup={IMAGE_REQUEST_GROUP.PROJECT_ACTIVITY_AVATARS}
                    cache={avatarCache}
                    placeholder={<div className={cx('avatar-placeholder')} />}
                  />
                  <div className={cx('activity-wrapper')}>
                    <div className={cx('activity-line')}>{action}</div>
                    <AbsRelTime
                      startTime={new Date(lastModified).getTime()}
                      customClass={cx('time')}
                    />
                  </div>
                </div>
              )
            );
          })}
        </div>
      ))}
    </>
  );
};
