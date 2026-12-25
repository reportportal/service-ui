/*
 * Copyright 2024 EPAM Systems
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

import { KeyboardEvent, MouseEvent } from 'react';
import Link from 'redux-first-router-link';

import { createClassnames, highlightText } from 'common/utils';
import { isEnterOrSpaceKey } from 'common/utils/helperUtils/eventUtils';
import { AdaptiveTagList } from 'pages/inside/productVersionPage/linkedTestCasesTab/tagList';
import { PriorityIcon } from 'pages/inside/common/priorityIcon';
import type { TestCasePriority } from 'types/testCase';

import styles from './testCaseNameCell.scss';

const cx = createClassnames(styles);

interface TestCaseNameCellProps {
  displayId: string;
  priority: TestCasePriority;
  name: string;
  tags: string[];
  searchQuery?: string;
  onOpen: () => void;
  // Route of the test case page: the ID and the name become one link to it, and a click on the
  // rest of the name line still calls onOpen
  detailsLink?: object;
}

export const TestCaseNameCell = ({
  displayId,
  priority,
  name,
  tags,
  searchQuery,
  onOpen,
  detailsLink,
}: TestCaseNameCellProps) => {
  const title = `${displayId} ${name}`;
  const priorityIcon = priority && <PriorityIcon priority={priority} withTooltip />;
  // The title is on the text only, so that the priority icon shows just its own tooltip
  const nameText = (
    <>
      <span className={cx('business-id')} title={title}>
        {highlightText(displayId, searchQuery || '', cx('highlight'))}
      </span>
      <span className={cx('test-name')} title={title}>
        {highlightText(name, searchQuery || '', cx('highlight'))}
      </span>
    </>
  );

  // the test case page opens instead of the side panel
  const handleDetailsLinkClick = (event: MouseEvent) => event.stopPropagation();

  // With the link, a click anywhere on the item outside the link opens the side panel,
  // except the controls of the tag list ("+N", "Show less")
  const handleSectionClick = (event: MouseEvent) => {
    if (!(event.target as Element).closest('button')) {
      onOpen();
    }
  };

  // keys pressed on the link or the tag list controls do their own thing
  const handleSectionKeyDown = (event: KeyboardEvent) => {
    if (event.target === event.currentTarget && isEnterOrSpaceKey(event)) {
      event.preventDefault();
      onOpen();
    }
  };

  const sectionProps = detailsLink
    ? {
        role: 'button' as const,
        tabIndex: 0,
        onClick: handleSectionClick,
        onKeyDown: handleSectionKeyDown,
      }
    : {};

  return (
    <div
      className={cx('name-section', { 'name-section--with-link': !!detailsLink })}
      {...sectionProps}
    >
      {detailsLink ? (
        <div className={cx('name-line', 'name-line--with-link')}>
          {priorityIcon}
          <Link
            to={detailsLink}
            className={cx('details-link')}
            onClick={handleDetailsLinkClick}
            // dragging works from the drag handle only
            draggable={false}
          >
            {nameText}
          </Link>
        </div>
      ) : (
        <button type="button" className={cx('name-line')} onClick={onOpen}>
          {priorityIcon}
          {nameText}
        </button>
      )}
      <div className={cx('tags-section', { 'tags-section--with-priority': !!priority })}>
        <AdaptiveTagList tags={tags} isShowAllView />
      </div>
    </div>
  );
};
