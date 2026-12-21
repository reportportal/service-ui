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

import { containTab } from 'common/utils/containTab';
import { ComponentProps, FC, ReactNode, useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { Popover } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { manualLaunchTestCaseExecutionsSelector } from 'controllers/manualLaunch';
import { Divider } from 'pages/inside/projectSettingsPageContainer/content/elements';
import { ExecutionStatus } from 'pages/inside/manualLaunchesPage/types';
import type { ExecutionStatusChangePlace } from 'components/main/analytics/events/ga4Events/manualLaunchesPageEvents';

import { STATUS_CONFIG } from '../manualLaunchExecutionPage/constants';
import type { ExecutionStatusType } from '../manualLaunchExecutionPage/types';
import { useExecutionStatusModal } from '../manualLaunchExecutionPage/executionStatusConfirmModal';
import { ExecutionStatusBadge } from '../executionStatusBadge';
import { messages } from './messages';
import { messages as commonMessages } from '../manualLaunchExecutionPage/messages';

import styles from './executionStatusPopover.scss';

const cx = createClassnames(styles);

interface ExecutionStatusPopoverProps {
  executionId: number;
  currentStatus: ExecutionStatus;
  isOpened: boolean;
  setIsOpened: (isOpened: boolean) => void;
  place: ExecutionStatusChangePlace;
  children: ReactNode;
  shouldUsePortal?: ComponentProps<typeof Popover>['shouldUsePortal'];
  strategy?: ComponentProps<typeof Popover>['strategy'];
  onStatusSet?: () => void;
  footerAction?: { label: string; onClick: () => void };
}

export const ExecutionStatusPopover: FC<ExecutionStatusPopoverProps> = ({
  executionId,
  currentStatus,
  isOpened,
  setIsOpened,
  place,
  children,
  shouldUsePortal,
  strategy,
  onStatusSet,
  footerAction,
}) => {
  const { formatMessage } = useIntl();
  const { openModal } = useExecutionStatusModal();
  const executions = useSelector(manualLaunchTestCaseExecutionsSelector);

  const status = executions.find((e) => e.id === executionId)?.executionStatus ?? currentStatus;
  const statusKey = status.toLowerCase() as ExecutionStatusType;
  const availableStatuses = (Object.keys(STATUS_CONFIG) as ExecutionStatusType[]).filter(
    (s) => s !== statusKey,
  );

  const handleStatusChange = (newStatus: string) => {
    openModal({
      executionId,
      status: newStatus as ExecutionStatusType,
      currentStatus: status,
      place,
      onStatusSet,
    });
    setIsOpened(false);
  };

  const focusFirst = useCallback((element: HTMLDivElement | null) => {
    element?.querySelector('button')?.focus({ preventScroll: true });
  }, []);

  const renderPopoverContent = () => (
    <div
      className={cx('status-options', { 'with-action': Boolean(footerAction) })}
      ref={footerAction ? focusFirst : undefined}
      onKeyDown={
        footerAction
          ? (event) => {
              containTab(event);
              if (event.key === 'Escape') {
                event.stopPropagation();
                setIsOpened(false);
                document
                  .getElementById(`execution-menu-${executionId}`)
                  ?.focus({ preventScroll: true });
              }
            }
          : undefined
      }
    >
      {availableStatuses.map((status) => (
        <button
          key={status}
          type="button"
          className={cx('status-option')}
          onClick={() => handleStatusChange(status)}
        >
          {formatMessage(messages.markAs, { status: <ExecutionStatusBadge status={status} /> })}
        </button>
      ))}
      {status !== ExecutionStatus.TO_RUN && (
        <>
          {!footerAction && <Divider />}
          <button
            key={status}
            type="button"
            className={cx('status-option')}
            onClick={() => handleStatusChange(ExecutionStatus.TO_RUN)}
          >
            {formatMessage(commonMessages.clearStatus)}
          </button>
        </>
      )}
      {footerAction && (
        <>
          <Divider />
          <button
            type="button"
            className={cx('status-option')}
            onClick={() => {
              setIsOpened(false);
              footerAction.onClick();
            }}
          >
            {footerAction.label}
          </button>
        </>
      )}
    </div>
  );

  return (
    <Popover
      content={renderPopoverContent()}
      className={cx('popover')}
      placement={footerAction ? 'bottom-end' : 'bottom'}
      isOpened={isOpened}
      setIsOpened={setIsOpened}
      isCentered={false}
      shouldUsePortal={shouldUsePortal}
      strategy={strategy}
    >
      {children}
    </Popover>
  );
};
