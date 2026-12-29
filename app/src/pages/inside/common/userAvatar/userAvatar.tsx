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

import type { ReactElement } from 'react';
import { useSelector } from 'react-redux';

import { createClassnames } from 'common/utils';
import { URLS } from 'common/urls';
import { Image } from 'components/main/image';
import type { ImageCache } from 'components/main/image/imageBlobCache';
import { idSelector, photoTimeStampSelector } from 'controllers/user';

import styles from './userAvatar.scss';

const cx = createClassnames(styles);

// DS Userpic palette
const LETTER_COLORS = Array.from(
  { length: 10 },
  (_, index) => `var(--rp-ui-icon-userpic-${index + 1})`,
);
const NEUTRAL_LETTER_COLOR = 'var(--rp-ui-base-e-300)';
const UNKNOWN_USER_LETTER = '?';

const getLetter = (userName?: string): string =>
  Array.from(userName?.trim() ?? '')[0]?.toUpperCase() ?? UNKNOWN_USER_LETTER;

// the same user always gets the same color
const getLetterColor = (userId?: string | number): string =>
  LETTER_COLORS[Number(userId) % LETTER_COLORS.length] ?? NEUTRAL_LETTER_COLOR;

interface UserAvatarProps {
  // without it only the letter is shown, and no avatar is requested
  userId?: string | number;
  userName?: string;
  className?: string;
  thumbnail?: boolean;
  timestamp?: number;
  requestGroup?: string;
  lazy?: boolean;
  // shown instead of the animated preloader, keep it static in long lists
  placeholder?: ReactElement;
  cache?: ImageCache;
}

export const UserAvatar = ({
  userId,
  userName,
  className = '',
  thumbnail = false,
  timestamp,
  requestGroup,
  lazy = false,
  placeholder,
  cache,
}: UserAvatarProps): ReactElement => {
  const currentUserId = useSelector(idSelector);
  const photoTimeStamp = useSelector(photoTimeStampSelector);
  const isCurrentUser = currentUserId === userId;
  const cacheBustTimestamp = timestamp ?? (thumbnail && isCurrentUser ? photoTimeStamp : undefined);
  const letter = (
    <div className={cx('letter')} style={{ backgroundColor: getLetterColor(userId) }} aria-hidden>
      {getLetter(userName)}
    </div>
  );

  return (
    <div className={cx('user-avatar', className)}>
      {userId ? (
        <Image
          className={cx('avatar')}
          src={URLS.userAvatar(userId, thumbnail, cacheBustTimestamp)}
          alt="avatar"
          fallback={letter}
          placeholder={placeholder}
          preloaderColor="charcoal"
          requestGroup={requestGroup}
          lazy={lazy}
          cache={cache}
        />
      ) : (
        letter
      )}
    </div>
  );
};
