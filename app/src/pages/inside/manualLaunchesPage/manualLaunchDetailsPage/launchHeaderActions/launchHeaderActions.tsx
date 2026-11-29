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
import { compact } from 'es-toolkit';
import { isEmpty } from 'es-toolkit/compat';
import { Button, MeatballMenuIcon } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { PopoverControl, PopoverItem } from 'pages/common/popoverControl';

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

  const menuItems: PopoverItem[] = compact([
    canEditLaunch && {
      label: formatMessage(launchSidePanelMessages.editLaunch),
      onClick: handleEdit,
    },
    canDeleteLaunch && {
      label: formatMessage(launchSidePanelMessages.deleteLaunch),
      variant: 'danger',
      onClick: handleDelete,
    },
  ]);

  // A Viewer has no launch actions, so the menu is not shown at all.
  if (isEmpty(menuItems)) {
    return null;
  }

  // Portal: the sticky page header is a lower stacking context than the executions list below it.
  return (
    <PopoverControl items={menuItems} placement="bottom-end" shouldUsePortal>
      <Button
        variant="ghost"
        className={cx('launch-header-actions__trigger')}
        data-automation-id="manualLaunchActionsButton"
      >
        <MeatballMenuIcon />
      </Button>
    </PopoverControl>
  );
};
