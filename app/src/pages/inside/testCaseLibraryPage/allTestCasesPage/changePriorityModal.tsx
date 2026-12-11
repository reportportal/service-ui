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

import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useIntl } from 'react-intl';
import { useTracking } from 'react-tracking';
import { Modal } from '@reportportal/ui-kit';

import { TEST_CASE_LIBRARY_EVENTS } from 'analyticsEvents/testCaseLibraryPageEvents';
import { hideModalAction, withModal } from 'controllers/modal';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { BatchSelection } from 'pages/inside/common/bulkSelection';
import { PrioritySelect } from '../prioritySelect/prioritySelect';
import { useTestCase } from '../hooks/useTestCase';
import { messages } from './messages';

export const CHANGE_PRIORITY_MODAL_KEY = 'changePriorityModalKey';

interface ChangePriorityModalProps {
  data: {
    priority: string;
    selectedRowIds: number[];
    selection?: BatchSelection;
    onClearSelection: () => void;
  };
}

const ChangePriorityModal = ({ data }: ChangePriorityModalProps) => {
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const { trackEvent } = useTracking();
  const [priority, setPriority] = useState(data.priority);
  const { batchUpdatePriority } = useTestCase();

  const hideModal = () => dispatch(hideModalAction());

  const handleSave = async () => {
    trackEvent(TEST_CASE_LIBRARY_EVENTS.SUBMIT_BULK_CHANGE_PRIORITY);
    await batchUpdatePriority(
      {
        testCaseIds: data.selectedRowIds,
        selection: data.selection,
        priority,
      },
      data.onClearSelection,
    );
  };

  const okButton = {
    children: formatMessage(COMMON_LOCALE_KEYS.SAVE),
    onClick: handleSave,
  };

  const cancelButton = {
    children: formatMessage(COMMON_LOCALE_KEYS.CANCEL),
    onClick: hideModal,
  };

  return (
    <Modal
      title={formatMessage(messages.changePriorityTitle)}
      okButton={okButton}
      cancelButton={cancelButton}
      onClose={hideModal}
    >
      <PrioritySelect value={priority} onChange={setPriority} />
    </Modal>
  );
};

export default withModal(CHANGE_PRIORITY_MODAL_KEY)(ChangePriorityModal);
