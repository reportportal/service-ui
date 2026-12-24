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

import { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { createClassnames } from 'common/utils';
import styles from './pageAnnouncer.scss';

const cx = createClassnames(styles);

// Entity names are loaded after navigation, so wait until the title is stable.
export const ANNOUNCE_DELAY = 500;

const pathnameSelector = (state: { location?: { pathname?: string } }) =>
  state.location?.pathname ?? '';

interface PageAnnouncerProps {
  message: string;
}

/*
 * Screen readers do not announce document.title changes in a single page app.
 * After navigation to another page this live region reads the new page name.
 * Nothing is announced on the first load (browser reads the title itself) and when only
 * query (sorting, paging) or the title (locale switch, loaded name) changes on the same page.
 */
export const PageAnnouncer = ({ message }: PageAnnouncerProps) => {
  const pathname = useSelector(pathnameSelector);
  const announcedPathname = useRef(pathname);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (pathname === announcedPathname.current) {
      return undefined;
    }

    const timer = setTimeout(() => {
      announcedPathname.current = pathname;
      // the same text is not read again by screen readers, so make it differ
      setAnnouncement((previous) => (previous === message ? `${message}\u00A0` : message));
    }, ANNOUNCE_DELAY);

    return () => clearTimeout(timer);
  }, [pathname, message]);

  return (
    <div className={cx('page-announcer')} role="status" aria-live="polite" aria-atomic="true">
      {announcement}
    </div>
  );
};
