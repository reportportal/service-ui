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
import { useDispatch, useSelector, useStore } from 'react-redux';
import { noop } from 'es-toolkit';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { apiErrorNotificationAction } from 'common/manualLaunches/batchResultNotifications';
import { projectKeySelector } from 'controllers/project';
import { MANUAL_LAUNCHES_PAGE } from 'controllers/pages';
import { getManualLaunchAction } from 'controllers/manualLaunch';
import { AppState } from 'types/store';

import { useEditManualLaunchModal } from '../../editManualLaunchModal';
import { messages as editManualLaunchMessages } from '../../editManualLaunchModal/messages';
import { useDeleteManualLaunchModal } from '../../deleteManualLaunchModal';
import { ManualLaunchItem } from '../../types';

interface UseLaunchHeaderActionsParams {
  launchId: number;
  launchName: string;
}

const isLaunchPageOpen = (state: AppState, launchId: number) =>
  String(state.location?.payload?.launchId) === String(launchId);

export const useLaunchHeaderActions = ({ launchId, launchName }: UseLaunchHeaderActionsParams) => {
  const dispatch = useDispatch();
  const store = useStore<AppState>();
  const projectKey = useSelector(projectKeySelector);
  const editAbortControllerRef = useRef<AbortController | null>(null);

  // Leaving the page must not open the edit modal of a launch fetched for it.
  useEffect(() => () => editAbortControllerRef.current?.abort(), []);

  const reloadLaunch = useCallback(() => {
    // The modal may finish after the user has left the launch page.
    if (isLaunchPageOpen(store.getState(), launchId)) {
      dispatch(getManualLaunchAction({ launchId, force: true }));
    }
  }, [dispatch, store, launchId]);

  const redirectToList = useCallback(() => {
    const state = store.getState();

    if (!isLaunchPageOpen(state, launchId)) {
      return;
    }

    const { organizationSlug, projectSlug } = state.location.payload as {
      organizationSlug: string;
      projectSlug: string;
    };

    dispatch({ type: MANUAL_LAUNCHES_PAGE, payload: { organizationSlug, projectSlug } });
  }, [dispatch, store, launchId]);

  const { openModal: openEditModal } = useEditManualLaunchModal({
    onSuccess: reloadLaunch,
    successMessage: editManualLaunchMessages.changesSavedSuccess,
  });
  const { openModal: openDeleteModal } = useDeleteManualLaunchModal({
    onSuccess: redirectToList,
  });

  // The launch in the store may come from the list, without all fields of the edit form.
  const handleEdit = useCallback(() => {
    editAbortControllerRef.current?.abort();
    const abortController = new AbortController();
    editAbortControllerRef.current = abortController;

    const fetchAndOpenModal = async () => {
      try {
        const launchData = await fetch<ManualLaunchItem>(
          URLS.manualLaunchById(projectKey, launchId),
          { signal: abortController.signal },
        );

        if (abortController.signal.aborted) {
          return;
        }

        openEditModal({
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

    fetchAndOpenModal().catch(noop);
  }, [dispatch, openEditModal, projectKey, launchId]);

  const handleDelete = useCallback(() => {
    openDeleteModal({ id: launchId, name: launchName, refetchList: false });
  }, [openDeleteModal, launchId, launchName]);

  return { handleEdit, handleDelete };
};
