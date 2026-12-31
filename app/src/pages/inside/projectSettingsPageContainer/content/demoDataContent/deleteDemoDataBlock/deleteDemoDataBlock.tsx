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

import { defineMessages, MessageDescriptor, useIntl } from 'react-intl';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { useTracking } from 'react-tracking';
import { Button } from '@reportportal/ui-kit';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { DeleteConfirmationModal } from 'components/deleteConfirmationModal';
import { PROJECT_SETTINGS_DEMO_DATA_EVENTS } from 'analyticsEvents/projectSettingsPageEvents';
import { showModalAction } from 'controllers/modal';
import {
  showDefaultErrorNotification,
  showInfoNotification,
  showSuccessNotification,
} from 'controllers/notification';
import { projectKeySelector } from 'controllers/project';
import {
  DEMO_DATA_DELETE,
  DEMO_PACK_HERO,
  demoDataOperationSelector,
  demoDataStatusSelector,
  fetchDemoDataStatusAction,
  finishDemoDataOperationAction,
  setDemoDataKeptAction,
  startDemoDataOperation,
} from 'controllers/demoData';

const messages = defineMessages({
  deleteButtonTitle: {
    id: 'DeleteDemoDataBlock.deleteButtonTitle',
    defaultMessage: 'Delete Demo Data',
  },
  modalTitle: {
    id: 'DeleteDemoDataBlock.modalTitle',
    defaultMessage: 'Delete Demo Data',
  },
  modalDescription: {
    id: 'DeleteDemoDataBlock.modalDescription',
    defaultMessage:
      'Are you sure you want to delete the demo data? Its launches, dashboard, filter and test management data will be deleted. Objects that your own data still uses will be kept. Auto Pattern-Analysis stays turned on in the project.',
  },
  deleted: {
    id: 'DeleteDemoDataBlock.deleted',
    defaultMessage: 'Demo data has been deleted: {items}',
  },
  deletedWithKept: {
    id: 'DeleteDemoDataBlock.deletedWithKept',
    defaultMessage:
      'Demo data has been deleted: {items}. Some objects were kept, see the list on the page.',
  },
  nothingDeleted: {
    id: 'DeleteDemoDataBlock.nothingDeleted',
    defaultMessage: 'There is no demo data to delete',
  },
  nothingDeletedWithKept: {
    id: 'DeleteDemoDataBlock.nothingDeletedWithKept',
    defaultMessage: 'No demo data was deleted. Some objects were kept, see the list on the page.',
  },
  launches: {
    id: 'DeleteDemoDataBlock.launches',
    defaultMessage: '{count, plural, one {# launch} other {# launches}}',
  },
  dashboards: {
    id: 'DeleteDemoDataBlock.dashboards',
    defaultMessage: '{count, plural, one {# dashboard} other {# dashboards}}',
  },
  filters: {
    id: 'DeleteDemoDataBlock.filters',
    defaultMessage: '{count, plural, one {# filter} other {# filters}}',
  },
  patterns: {
    id: 'DeleteDemoDataBlock.patterns',
    defaultMessage: '{count, plural, one {# pattern rule} other {# pattern rules}}',
  },
  subtypes: {
    id: 'DeleteDemoDataBlock.subtypes',
    defaultMessage: '{count, plural, one {# defect type} other {# defect types}}',
  },
  folders: {
    id: 'DeleteDemoDataBlock.folders',
    defaultMessage: '{count, plural, one {# folder} other {# folders}}',
  },
  cases: {
    id: 'DeleteDemoDataBlock.cases',
    defaultMessage: '{count, plural, one {# test case} other {# test cases}}',
  },
  milestones: {
    id: 'DeleteDemoDataBlock.milestones',
    defaultMessage: '{count, plural, one {# milestone} other {# milestones}}',
  },
  plans: {
    id: 'DeleteDemoDataBlock.plans',
    defaultMessage: '{count, plural, one {# test plan} other {# test plans}}',
  },
  runs: {
    id: 'DeleteDemoDataBlock.runs',
    defaultMessage: '{count, plural, one {# run} other {# runs}}',
  },
});

// The response of DELETE /v1/demo/{projectKey}. Each "kept" entry is the object and the reason, as one line.
export interface DemoDataDeleteResult {
  launches: number;
  dashboards: number;
  filters: number;
  patterns: number;
  subtypes: number;
  tms: {
    runs: number;
    plans: number;
    milestones: number;
    cases: number;
    folders: number;
  };
  kept: string[];
}

// The running generate or delete request of the project, from controllers/demoData
interface DemoDataOperation {
  type: string;
  id: string;
}

// What the server said about the project's demo data, from controllers/demoData
interface DemoDataStatus {
  pack: string | null;
  packs?: { name: string; allowed: boolean }[];
}

export const DeleteDemoDataBlock = () => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const store = useStore();
  const { trackEvent } = useTracking();
  const projectKey = useSelector(projectKeySelector);
  // the request lives in the store, so it is still known after the page is left and opened again
  const operation = useSelector(
    (state) => demoDataOperationSelector(state, projectKey) as DemoDataOperation | null,
  );
  const status = useSelector(
    (state) => demoDataStatusSelector(state, projectKey) as DemoDataStatus | null,
  );
  // deleting the full demo needs the same role as generating it
  // nothing to delete while the project has no demo data (or its state is not known yet)
  const noDemoData = !status?.pack;
  const notAllowed =
    status?.pack === DEMO_PACK_HERO &&
    status.packs?.some((pack) => pack.name === DEMO_PACK_HERO && !pack.allowed);

  // the deleted objects as "5 launches, 1 dashboard, ...", leaving out the types with nothing deleted
  const describeDeleted = (result: Partial<DemoDataDeleteResult>) => {
    const tms: Partial<DemoDataDeleteResult['tms']> = result.tms ?? {};
    const counts: [MessageDescriptor, number | undefined][] = [
      [messages.launches, result.launches],
      [messages.dashboards, result.dashboards],
      [messages.filters, result.filters],
      [messages.patterns, result.patterns],
      [messages.subtypes, result.subtypes],
      [messages.folders, tms.folders],
      [messages.cases, tms.cases],
      [messages.milestones, tms.milestones],
      [messages.plans, tms.plans],
      [messages.runs, tms.runs],
    ];
    return counts
      .filter(([, count]) => Number(count) > 0)
      .map(([message, count]) => formatMessage(message, { count }))
      .join(', ');
  };

  // runs on confirm, so it is checked again here: a generate may have started while the modal was open
  const deleteDemoData = () => {
    // the project of the request, also when another project is open by the time it ends
    const requestProjectKey = projectKey;
    const id = startDemoDataOperation(store, requestProjectKey, DEMO_DATA_DELETE);
    if (!id) {
      return;
    }

    fetch<DemoDataDeleteResult>(URLS.deleteDemoData(requestProjectKey), { method: 'DELETE' })
      .then((result) => {
        const kept = result?.kept ?? [];
        const items = describeDeleted(result ?? {});
        let message;
        if (items) {
          message = formatMessage(kept.length ? messages.deletedWithKept : messages.deleted, {
            items,
          });
        } else {
          message = formatMessage(
            kept.length ? messages.nothingDeletedWithKept : messages.nothingDeleted,
          );
        }
        dispatch(setDemoDataKeptAction({ projectKey: requestProjectKey, kept }));
        dispatch(items ? showSuccessNotification({ message }) : showInfoNotification({ message }));
      })
      .catch((error: { message: string }) => {
        dispatch(showDefaultErrorNotification(error));
      })
      .finally(() => {
        dispatch(finishDemoDataOperationAction({ projectKey: requestProjectKey, id }));
        dispatch(fetchDemoDataStatusAction({ projectKey: requestProjectKey }));
      });
  };

  // GA4 event 76: on the click of Delete in the dialog; opening the dialog and Cancel send nothing
  const onConfirmDelete = () => {
    trackEvent(PROJECT_SETTINGS_DEMO_DATA_EVENTS.CLICK_DELETE_DATA_IN_DEMO_DATA_TAB);
    deleteDemoData();
  };

  const confirmDelete = () => {
    dispatch(
      showModalAction({
        component: (
          <DeleteConfirmationModal
            title={formatMessage(messages.modalTitle)}
            description={formatMessage(messages.modalDescription)}
            onConfirm={onConfirmDelete}
          />
        ),
      }),
    );
  };

  return (
    <Button
      variant="ghost"
      onClick={confirmDelete}
      disabled={!!operation || noDemoData || notAllowed}
      data-automation-id="deleteDemoDataButton"
    >
      {formatMessage(messages.deleteButtonTitle)}
    </Button>
  );
};
