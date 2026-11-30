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
import { Button, MeatballMenuIcon } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { ActionMenu, ActionItem } from 'components/actionMenu';

import { messages as launchSidePanelMessages } from '../../launchSidePanel/messages';
import { useLaunchHeaderActions } from './useLaunchHeaderActions';

import styles from './launchHeaderActions.scss';

const cx = createClassnames(styles);

interface LaunchHeaderActionsProps {
  launchId: number;
  launchName: string;
}

export const LaunchHeaderActions = ({ launchId, launchName }: LaunchHeaderActionsProps) => {
  const { formatMessage } = useIntl();
  const { canEditLaunch, canDeleteLaunch } = useUserPermissions();
  const { handleEdit, handleDelete } = useLaunchHeaderActions({ launchId, launchName });

  const actions: ActionItem[] = [
    {
      label: formatMessage(launchSidePanelMessages.editLaunch),
      onClick: handleEdit,
      hasPermission: canEditLaunch,
    },
    {
      label: formatMessage(launchSidePanelMessages.deleteLaunch),
      onClick: handleDelete,
      danger: true,
      hasPermission: canDeleteLaunch,
    },
  ];

  // Portal: the sticky page header is a lower stacking context than the executions list.
  return (
    <ActionMenu
      actions={actions}
      placement="bottom-end"
      shouldUsePortal
      trigger={
        <Button
          variant="ghost"
          className={cx('launch-header-actions__trigger')}
          data-automation-id="manualLaunchActionsButton"
        >
          <MeatballMenuIcon />
        </Button>
      }
    />
  );
};
