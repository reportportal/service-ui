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
import { Button, CheckmarkIcon, CloseIcon } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { BULK_COMMON_LOCALE_KEYS } from 'common/constants/localization';

import { messages } from '../messages';

import styles from './bulkSelectionPanel.scss';

const cx = createClassnames(styles);

interface BulkSelectionPanelProps {
  selectedCount: number;
  onClearSelection: () => void;
  /** Number of items of the list on all pages; "Select all" is offered when it is given. */
  totalCount?: number;
  onSelectAll?: () => void;
}

/**
 * The selection part of the bulk action panel: the selected count, "Select all {N}" and
 * "Clear Selection". It replaces the ui-kit Selection, which has no "Select all" yet; swap it
 * for the ui-kit component once the Design System version is published.
 */
export const BulkSelectionPanel = ({
  selectedCount,
  onClearSelection,
  totalCount,
  onSelectAll,
}: BulkSelectionPanelProps) => {
  const { formatMessage } = useIntl();
  const selectedCaption = formatMessage(BULK_COMMON_LOCALE_KEYS.SELECTED);
  const clearSelectionCaption = formatMessage(messages.clearSelection);

  return (
    <div className={cx('bulk-selection-panel')}>
      <p>
        <span className={cx('selected-count')}>{selectedCount}</span>
        <span className={cx('selected-caption')}>{selectedCaption}</span>
      </p>
      <div className={cx('divider')} />
      {onSelectAll && totalCount !== undefined && (
        <Button
          variant="ghost"
          icon={<CheckmarkIcon />}
          iconPlace="start"
          className={cx('button')}
          onClick={onSelectAll}
        >
          {formatMessage(messages.selectAll, { count: totalCount })}
        </Button>
      )}
      <Button
        variant="text"
        icon={<CloseIcon />}
        iconPlace="start"
        className={cx('button')}
        onClick={onClearSelection}
        aria-label={`${clearSelectionCaption} - ${selectedCount} ${selectedCaption}`}
      >
        {clearSelectionCaption}
      </Button>
    </div>
  );
};
