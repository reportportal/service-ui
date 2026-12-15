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

import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { FieldText, Modal, SystemMessage } from '@reportportal/ui-kit';
import { hideModalAction } from 'controllers/modal';
import {
  ADD_LICENCE_MODAL_ID,
  marketplaceLicenceLoadingSelector,
  marketplaceLicenceRejectionSelector,
} from 'controllers/plugins';
import { MARKETPLACE_LICENCE_MAX_LENGTHS } from 'controllers/plugins/constants';
import styles from './addLicenceModal.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  title: {
    id: 'AddLicenceModal.title',
    defaultMessage: 'Add License',
  },
  add: {
    id: 'AddLicenceModal.add',
    defaultMessage: 'Add',
  },
  cancel: {
    id: 'AddLicenceModal.cancel',
    defaultMessage: 'Cancel',
  },
  customerId: {
    id: 'AddLicenceModal.customerId',
    defaultMessage: 'Customer ID',
  },
  customerIdHelp: {
    id: 'AddLicenceModal.customerIdHelp',
    defaultMessage:
      'Identifies your organization to the marketplace. Delivered together with the license key.',
  },
  licenceKey: {
    id: 'AddLicenceModal.licenceKey',
    defaultMessage: 'License key',
  },
  licenceKeyHelp: {
    id: 'AddLicenceModal.licenceKeyHelp',
    defaultMessage:
      'Stored encrypted and never shown again. Required only to install premium plugins — the rest' +
      ' of the marketplace works without it.',
  },
  // Said here and again on success, deliberately: the key is checked at install, not at save.
  noticeTitle: {
    id: 'AddLicenceModal.noticeTitle',
    defaultMessage: 'How the license is used',
  },
  noticeBody: {
    id: 'AddLicenceModal.noticeBody',
    defaultMessage:
      'The key is stored on this instance and checked by the marketplace when you install or' +
      ' upgrade a premium plugin.',
  },
  requiredField: {
    id: 'Common.requiredFieldHint',
    defaultMessage: 'Field is required',
  },
  // Describes what the check actually catches — a truncated or mis-pasted value — and claims
  // nothing about validity, which this screen cannot judge. Nothing PEM-shaped is asked for: the
  // key is one line of base64.
  keyMalformed: {
    id: 'AddLicenceModal.keyMalformed',
    defaultMessage:
      "That doesn't look like a complete license key. Paste the whole value delivered with your" +
      ' purchase.',
  },
  keyTooLong: {
    id: 'AddLicenceModal.keyTooLong',
    defaultMessage: 'The license key cannot be longer than {max} characters.',
  },
  customerIdTooLong: {
    id: 'AddLicenceModal.customerIdTooLong',
    defaultMessage: 'The customer ID cannot be longer than {max} characters.',
  },
});

// base64: the standard alphabet, with `=` padding only at the end
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

/**
 * Whether a trimmed key could be a base64 value at all.
 *
 * <p>Shape only, and deliberately no further. The service decides whether the value is a usable
 * Ed25519 key, and the marketplace decides at download whether it is entitled; nothing here can.
 * So this does not decode and does not measure the decoded length: it catches a paste that picked
 * up stray characters or line breaks, which is the one failure the admin can still fix while
 * looking at the field. Anything subtler comes back from the server, under the same field.
 */
export const isBase64Shaped = (value) => BASE64.test(value);

const ESCAPE_KEY = 'Escape';

/**
 * Keeps the dialog open while `locked`. The kit's Modal closes itself on Esc and on its header
 * cross with no way to veto it, so both are stopped in the capture phase, before the Modal (or
 * React) sees them. Cancel and the overlay are switched off through the Modal's own props.
 */
const useCloseLock = (locked, contentRef) => {
  useEffect(() => {
    if (!locked) {
      return undefined;
    }
    const stopEscape = (event) => {
      if (event.key === ESCAPE_KEY) {
        event.stopPropagation();
      }
    };
    // the header, with the cross in it, is the first child of the (focusable) modal window
    const stopHeaderClick = (event) => {
      const header = contentRef.current?.closest('[tabindex]')?.firstElementChild;
      if (header && !header.contains(contentRef.current) && header.contains(event.target)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('keydown', stopEscape, true);
    window.addEventListener('click', stopHeaderClick, true);

    return () => {
      window.removeEventListener('keydown', stopEscape, true);
      window.removeEventListener('click', stopHeaderClick, true);
    };
  }, [locked, contentRef]);
};

/**
 * Add License.
 *
 * <p>A dialog rather than a permanently open form: the stored key is masked and never returned, so
 * an input sitting open on the settings page would be ambiguous — unset, or set and hidden?
 *
 * <p>The dialog stays open while the save is in flight — Cancel, the cross, Esc and the overlay
 * are all held — and is closed by the save itself on success. A key the server refuses therefore
 * always lands in the open dialog, with the server's message under the key field.
 *
 * <p>Add is enabled until the admin first presses it. That press checks both fields and marks every
 * failing one; from then on Add stays disabled until the fields pass.
 */
export const AddLicenceModal = ({ data }) => {
  const { onSubmit } = data;
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const saving = useSelector(marketplaceLicenceLoadingSelector);
  const rejection = useSelector(marketplaceLicenceRejectionSelector);
  const contentRef = useRef(null);
  useCloseLock(saving, contentRef);

  const [customerId, setCustomerId] = useState('');
  const [licenceKey, setLicenceKey] = useState('');
  const [customerIdTouched, setCustomerIdTouched] = useState(false);
  const [licenceKeyTouched, setLicenceKeyTouched] = useState(false);
  const [attempted, setAttempted] = useState(false);
  // A rejection belongs to the value that was sent. It is shown only after this dialog sent one,
  // and stops being shown the moment the key is edited.
  const [showRejection, setShowRejection] = useState(false);

  // Trimmed before anything else. A key pasted out of a mail client or a terminal arrives with
  // stray spaces, and refusing a correct key over invisible whitespace is the worst failure this
  // dialog could produce.
  const trimmedCustomerId = customerId.trim();
  const trimmedKey = licenceKey.trim();

  const customerIdError = (() => {
    if (!trimmedCustomerId) {
      return formatMessage(messages.requiredField);
    }
    if (trimmedCustomerId.length > MARKETPLACE_LICENCE_MAX_LENGTHS.customerId) {
      return formatMessage(messages.customerIdTooLong, {
        max: MARKETPLACE_LICENCE_MAX_LENGTHS.customerId,
      });
    }
    return undefined;
  })();

  const licenceKeyError = (() => {
    if (!trimmedKey) {
      return formatMessage(messages.requiredField);
    }
    if (trimmedKey.length > MARKETPLACE_LICENCE_MAX_LENGTHS.privateKey) {
      return formatMessage(messages.keyTooLong, {
        max: MARKETPLACE_LICENCE_MAX_LENGTHS.privateKey,
      });
    }
    if (!isBase64Shaped(trimmedKey)) {
      return formatMessage(messages.keyMalformed);
    }
    return undefined;
  })();

  const valid = !customerIdError && !licenceKeyError;
  const serverError = showRejection && !saving && rejection ? rejection : undefined;
  const keyMessage = licenceKeyError || serverError;

  // Each failing field takes the error outline and its helper line is *replaced* by the message,
  // so the dialog keeps one height. The kit's field stacks the two by default, so the helper is
  // withheld while a message is on screen.
  const customerIdShowing = Boolean(customerIdError) && customerIdTouched;
  const licenceKeyShowing = Boolean(keyMessage) && licenceKeyTouched;

  const closeModal = () => {
    if (!saving) {
      dispatch(hideModalAction());
    }
  };

  const submit = () => {
    setAttempted(true);
    setCustomerIdTouched(true);
    setLicenceKeyTouched(true);
    if (!valid) {
      return;
    }
    setShowRejection(true);
    onSubmit({ customerId: trimmedCustomerId, privateKey: trimmedKey });
  };

  return (
    <Modal
      title={formatMessage(messages.title)}
      okButton={{
        children: formatMessage(messages.add),
        // a refused key stays refused until it is changed, so sending it again is not offered
        disabled: saving || (attempted && !valid) || Boolean(serverError),
        onClick: submit,
        'data-automation-id': 'submitButton',
      }}
      cancelButton={{
        children: formatMessage(messages.cancel),
        disabled: saving,
        'data-automation-id': 'cancelButton',
      }}
      allowCloseOutside={!saving}
      className={cx({ saving })}
      onClose={closeModal}
    >
      <div className={cx('content')} ref={contentRef}>
        <div className={cx('notice')} data-automation-id="licenceNotice">
          <SystemMessage mode="info" header={formatMessage(messages.noticeTitle)}>
            {formatMessage(messages.noticeBody)}
          </SystemMessage>
        </div>
        <div className={cx('field')}>
          <FieldText
            label={formatMessage(messages.customerId)}
            value={customerId}
            isRequired
            defaultWidth={false}
            error={customerIdError}
            touched={customerIdTouched}
            helpText={customerIdShowing ? undefined : formatMessage(messages.customerIdHelp)}
            data-automation-id="customerIdField"
            onBlur={() => setCustomerIdTouched(true)}
            onChange={(event) => setCustomerId(event.target.value)}
          />
        </div>
        <div className={cx('field')}>
          {/* One line: the key is a single line of base64, and the server reports anything wrong
              with it here, in place of the helper. */}
          <FieldText
            label={formatMessage(messages.licenceKey)}
            value={licenceKey}
            isRequired
            defaultWidth={false}
            error={keyMessage}
            touched={licenceKeyTouched}
            helpText={licenceKeyShowing ? undefined : formatMessage(messages.licenceKeyHelp)}
            data-automation-id="licenceKeyField"
            onBlur={() => setLicenceKeyTouched(true)}
            onChange={(event) => {
              setShowRejection(false);
              setLicenceKey(event.target.value);
            }}
          />
        </div>
      </div>
    </Modal>
  );
};

AddLicenceModal.propTypes = {
  data: PropTypes.shape({
    onSubmit: PropTypes.func.isRequired,
  }).isRequired,
};

/**
 * Raised as an element on the action rather than through the shared id registry: a dialog only
 * this section opens has no reason to be findable from anywhere else. The id is still set, so the
 * save can tell whether the dialog is still the one on screen.
 */
export const addLicenceModal = ({ onSubmit }) => ({
  id: ADD_LICENCE_MODAL_ID,
  component: <AddLicenceModal data={{ onSubmit }} />,
});
