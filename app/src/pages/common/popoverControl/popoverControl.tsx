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

import { ComponentProps, ReactElement, ReactNode } from 'react';
import { compact } from 'es-toolkit';
import { isArray, isEmpty } from 'es-toolkit/compat';
import { BubblesLoader, Popover, Tooltip } from '@reportportal/ui-kit';
import { VoidFn } from '@reportportal/ui-kit/common';

import { MODAL_POPUP_Z_INDEX } from 'common/constants/zIndex';
import { createClassnames } from 'common/utils';
import { NavLink } from 'components/main/navLink';
import { TruncatedText } from 'components/truncatedText';

import styles from './popoverControl.scss';

const cx = createClassnames(styles);

export interface PopoverItem {
  label: string;
  icon?: ReactElement;
  /** @deprecated Consider defining a variant instead */
  className?: string;
  disabled?: boolean;
  isLoading?: boolean;
  loadingLabel?: string;
  tooltip?: string;
  variant?: 'destructive' | 'danger' | 'text';
  /** Renders the item as a link (a native anchor), so it can be opened in a new tab */
  link?: object | string;
  onClick?: VoidFn;
}

const normalizeItemGroups = (items: PopoverItem[] | PopoverItem[][]): PopoverItem[][] => {
  if (isEmpty(items)) {
    return [[]];
  }

  return isArray(items[0]) ? (items as PopoverItem[][]) : [items as PopoverItem[]];
};

interface PopoverControlProps {
  items: PopoverItem[] | PopoverItem[][];
  placement?: ComponentProps<typeof Popover>['placement'];
  strategy?: ComponentProps<typeof Popover>['strategy'];
  shouldUsePortal?: ComponentProps<typeof Popover>['shouldUsePortal'];
  isFocusDisabled?: ComponentProps<typeof Popover>['isFocusDisabled'];
  isCompact?: boolean;
  /** Cuts long labels to the menu width; a cut label shows the full text in a tooltip */
  isLabelTruncated?: boolean;
  children?: ReactNode;
  isOpened?: boolean;
  setIsOpened?: (isOpened: boolean) => void;
  isLoading?: boolean;
}

export const PopoverControl = ({
  items,
  placement,
  strategy,
  shouldUsePortal,
  isFocusDisabled,
  isCompact = false,
  isLabelTruncated = false,
  children,
  isOpened,
  setIsOpened,
  isLoading = false,
}: PopoverControlProps) => {
  const tooltipRoot = document.getElementById('tooltip-root') ?? undefined;

  const renderItem = (item: PopoverItem, groupIndex: number, itemIndex: number) => {
    const {
      label,
      icon,
      className = '',
      variant,
      disabled,
      isLoading: isItemLoading = false,
      loadingLabel,
      tooltip,
      link,
      onClick,
    } = item;
    const isItemDisabled = Boolean(disabled) || isItemLoading;

    const buttonContent = (
      <>
        {icon} {isLabelTruncated ? <TruncatedText text={label} /> : label}
        {isItemLoading && (
          <span className={cx('popover-control__item-loader')} aria-hidden="true">
            <BubblesLoader />
          </span>
        )}
      </>
    );

    const itemClassName = cx('popover-control__item-button', className, {
      [`popover-control__item-button--${variant}`]: Boolean(variant),
      'popover-control__item-button--disabled': isItemDisabled,
      'popover-control__item-button--truncated': isLabelTruncated,
    });

    const itemContent = tooltip ? (
      <Tooltip
        content={tooltip}
        placement="right"
        tooltipClassName={cx('popover-control__tooltip')}
        zIndex={MODAL_POPUP_Z_INDEX}
        portalRoot={tooltipRoot}
      >
        {buttonContent}
      </Tooltip>
    ) : (
      buttonContent
    );

    return (
      <li key={`popover-control-g${groupIndex}-i${itemIndex}-${label}`}>
        {link && !isItemDisabled ? (
          <NavLink to={link} className={itemClassName} onClick={onClick}>
            {itemContent}
          </NavLink>
        ) : (
          <button
            type="button"
            className={itemClassName}
            disabled={isItemDisabled}
            aria-busy={isItemLoading || undefined}
            onClick={isItemDisabled ? undefined : onClick}
          >
            {itemContent}
          </button>
        )}
        {loadingLabel && (
          <span role="status" aria-live="polite" className={cx('popover-control__status')}>
            {isItemLoading ? loadingLabel : ''}
          </span>
        )}
      </li>
    );
  };

  const renderGroup = (group: PopoverItem[], groupIndex: number) => {
    const divider =
      groupIndex > 0 ? (
        <li
          key={`popover-control-g${groupIndex}-divider`}
          className={cx('popover-control__divider')}
          role="presentation"
        />
      ) : null;

    return compact([
      divider,
      ...group.map((item, itemIndex) => renderItem(item, groupIndex, itemIndex)),
    ]);
  };

  const renderList = () =>
    normalizeItemGroups(items).flatMap((group, groupIndex) => renderGroup(group, groupIndex));

  const content = isLoading ? (
    <div className={cx('popover-control__loading')}>
      <BubblesLoader />
    </div>
  ) : (
    <ul>{renderList()}</ul>
  );

  return (
    <Popover
      className={cx('popover-control', { 'popover-control--compact': isCompact })}
      isOpened={isOpened}
      content={content}
      placement={placement}
      strategy={strategy}
      shouldUsePortal={shouldUsePortal}
      isFocusDisabled={isFocusDisabled}
      setIsOpened={setIsOpened}
    >
      {children}
    </Popover>
  );
};
