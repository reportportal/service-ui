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

import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { MetaData } from '@reportportal/ui-kit/components/table/types';
import { VoidFn } from '@reportportal/ui-kit/common';

import { ActionMenu } from 'components/actionMenu';
import { useEditManualLaunchModal } from '../../editManualLaunchModal';
import type { ManualLaunchData } from '../../editManualLaunchModal/types';
import { useDuplicateManualLaunchModal } from '../../duplicateManualLaunchModal';
import { useRetentionPolicyModal } from '../../retentionPolicyModal';
import { ManualLaunchItem } from '../../types';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { RETENTION_POLICY } from 'common/constants/retentionPolicy';
import { projectKeySelector } from 'controllers/project';
import { apiErrorNotificationAction } from 'common/manualLaunches/batchResultNotifications';

import { useManualLaunchesListRowActions } from '../hooks/useManualLaunchesListRowActions';

interface SingleDeleteData {
  id: number;
  name: string;
}

interface ManualLaunchRowActionsProps {
  metaData: MetaData;
  onDelete: (data: SingleDeleteData) => void;
  onRefresh?: VoidFn;
}

export const ManualLaunchRowActions = ({
  metaData,
  onDelete,
  onRefresh,
}: ManualLaunchRowActionsProps) => {
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);
  const { openModal: openEditModal } = useEditManualLaunchModal({
    onSuccess: onRefresh,
  });
  const { openModal: openRetentionPolicyModal } = useRetentionPolicyModal({
    onSuccess: onRefresh,
  });
  const retentionPolicy = metaData.retentionPolicy as string | undefined;

  const { openModal: openDuplicateModal } = useDuplicateManualLaunchModal({
    onSuccess: onRefresh,
  });
  // Set by service-api#2984 (Quick Run); read defensively until it is merged.
  const isQuickLaunch = metaData.quickLaunch === true;

  const fetchAbortControllerRef = useRef<AbortController | null>(null);

  // Leaving the page (or the row) must not open a modal for a launch fetched for it.
  useEffect(() => () => fetchAbortControllerRef.current?.abort(), []);

  // Edit and Duplicate open with the launch as it is now on the server.
  const fetchLaunchAndOpen = useCallback(
    (openModal: (launchData: ManualLaunchData) => void) => {
      const launchId = metaData.id as number;

      fetchAbortControllerRef.current?.abort();
      const abortController = new AbortController();
      fetchAbortControllerRef.current = abortController;

      const fetchAndOpenModal = async () => {
        try {
          const launchData = await fetch<ManualLaunchItem>(
            URLS.manualLaunchById(projectKey, launchId),
            { signal: abortController.signal },
          );

          if (abortController.signal.aborted) {
            return;
          }

          openModal({
            id: launchData.id,
            name: launchData.name,
            description: launchData.description,
            testPlan: launchData.testPlan
              ? {
                  id: launchData.testPlan.id,
                  name: launchData.testPlan.name,
                  milestone: launchData.testPlan.milestone,
                }
              : null,
            attributes: launchData.attributes || [],
          });
        } catch (error) {
          if (!abortController.signal.aborted) {
            dispatch(apiErrorNotificationAction(error));
          }
        }
      };

      fetchAndOpenModal();
    },
    [metaData.id, projectKey, dispatch],
  );

  const handleEdit = useCallback(
    () => fetchLaunchAndOpen(openEditModal),
    [fetchLaunchAndOpen, openEditModal],
  );

  const handleDuplicate = useCallback(
    () => fetchLaunchAndOpen(openDuplicateModal),
    [fetchLaunchAndOpen, openDuplicateModal],
  );

  const handleDelete = useCallback(() => {
    onDelete({ id: metaData.id as number, name: metaData.name as string });
  }, [onDelete, metaData.id, metaData.name]);

  const handleChangeRetentionPolicy = useCallback(() => {
    openRetentionPolicyModal({
      launchId: metaData.id as number,
      policy:
        retentionPolicy === RETENTION_POLICY.IMPORTANT
          ? RETENTION_POLICY.REGULAR
          : RETENTION_POLICY.IMPORTANT,
    });
  }, [openRetentionPolicyModal, metaData.id, retentionPolicy]);

  const rowActions = useManualLaunchesListRowActions({
    onEdit: handleEdit,
    onDuplicate: handleDuplicate,
    onDelete: handleDelete,
    onChangeRetentionPolicy: handleChangeRetentionPolicy,
    retentionPolicy,
    isQuickLaunch,
  });

  return <ActionMenu actions={rowActions} />;
};
