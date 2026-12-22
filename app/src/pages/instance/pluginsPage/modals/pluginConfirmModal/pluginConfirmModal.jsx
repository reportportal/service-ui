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

import { useCallback, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useDispatch } from 'react-redux';
import classNames from 'classnames/bind';
import Parser from 'html-react-parser';
import { Modal } from '@reportportal/ui-kit';
import { hideModalAction } from 'controllers/modal';
import { ENTER_KEY_CODE } from 'common/constants/keyCodes';
import styles from './pluginConfirmModal.scss';

const cx = classNames.bind(styles);

/**
 * Confirm. Uninstall, Confirm. Disable and Confirm. Enable (27640:17515, 27675:18075, 27749:13341,
 * 27749:13360): the kit's dialog, which keeps the title in the case it is written in. The shared
 * confirmation dialog sets every title in capitals, and it is used across the app, so it stays as
 * it is and the plugin page asks through this one.
 *
 * <p>Red for the two actions that take something away (uninstall, switch off), the ordinary
 * primary for switching a plugin back on.
 */
export const PluginConfirmModal = ({ data }) => {
  const dispatch = useDispatch();
  const { title, message, confirmText, cancelText, danger, onConfirm } = data;
  const close = () => dispatch(hideModalAction());
  const confirm = useCallback(() => {
    dispatch(hideModalAction());
    onConfirm();
  }, [dispatch, onConfirm]);

  // the kit's dialog only closes on Escape; Ctrl/Cmd+Enter confirms, as in the shared dialog
  useEffect(() => {
    const onKeydown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.keyCode === ENTER_KEY_CODE) {
        confirm();
      }
    };
    document.addEventListener('keydown', onKeydown, false);

    return () => document.removeEventListener('keydown', onKeydown, false);
  }, [confirm]);

  return (
    <Modal
      title={title}
      okButton={{
        children: confirmText,
        variant: danger ? 'danger' : 'primary',
        onClick: confirm,
        'data-automation-id': 'submitButton',
      }}
      cancelButton={{ children: cancelText, 'data-automation-id': 'cancelButton' }}
      onClose={close}
    >
      <p className={cx('message')} data-automation-id="pluginConfirmMessage">
        {Parser(message)}
      </p>
    </Modal>
  );
};

PluginConfirmModal.propTypes = {
  data: PropTypes.shape({
    title: PropTypes.string.isRequired,
    /** Sanitised markup: the plugin's name arrives bold. */
    message: PropTypes.string.isRequired,
    confirmText: PropTypes.string.isRequired,
    cancelText: PropTypes.string.isRequired,
    danger: PropTypes.bool,
    onConfirm: PropTypes.func.isRequired,
  }).isRequired,
};

export const pluginConfirmModal = (data) => ({
  component: <PluginConfirmModal data={data} />,
});
