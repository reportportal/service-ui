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

import { useState } from 'react';
import { defineMessages, MessageDescriptor, useIntl } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { Button } from '@reportportal/ui-kit';
import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { DeleteConfirmationModal } from 'components/deleteConfirmationModal';
import { showModalAction } from 'controllers/modal';
import {
  showDefaultErrorNotification,
  showInfoNotification,
  showSuccessNotification,
} from 'controllers/notification';
import { projectKeySelector } from 'controllers/project';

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
      'Are you sure you want to delete the demo data? Its launches, dashboard, filter and test management data will be deleted. Objects that your own data still uses will be kept.',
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

interface DeleteDemoDataBlockProps {
  onDelete?: (kept: string[]) => void;
  onBusyChange?: (isBusy: boolean) => void;
  disabled?: boolean;
}

export const DeleteDemoDataBlock = ({
  onDelete = () => {},
  onBusyChange = () => {},
  disabled = false,
}: DeleteDemoDataBlockProps) => {
  const [isLoading, setIsLoadingState] = useState(false);

  const setIsLoading = (value: boolean) => {
    setIsLoadingState(value);
    onBusyChange(value);
  };
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const projectKey = useSelector(projectKeySelector);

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

  const deleteDemoData = () => {
    setIsLoading(true);

    fetch<DemoDataDeleteResult>(URLS.deleteDemoData(projectKey), { method: 'DELETE' })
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
        onDelete(kept);
        dispatch(items ? showSuccessNotification({ message }) : showInfoNotification({ message }));
        setIsLoading(false);
      })
      .catch((error: { message: string }) => {
        dispatch(showDefaultErrorNotification(error));
        setIsLoading(false);
      });
  };

  const confirmDelete = () => {
    dispatch(
      showModalAction({
        component: (
          <DeleteConfirmationModal
            title={formatMessage(messages.modalTitle)}
            description={formatMessage(messages.modalDescription)}
            onConfirm={deleteDemoData}
          />
        ),
      }),
    );
  };

  return (
    <Button
      variant="ghost"
      onClick={confirmDelete}
      disabled={isLoading || disabled}
      data-automation-id="deleteDemoDataButton"
    >
      {formatMessage(messages.deleteButtonTitle)}
    </Button>
  );
};
