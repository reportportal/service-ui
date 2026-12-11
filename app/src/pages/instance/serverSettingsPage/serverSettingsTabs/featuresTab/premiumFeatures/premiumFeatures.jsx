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

import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { BubblesLoader, Button } from '@reportportal/ui-kit';
import BinIcon from 'common/img/newIcons/bin-inline.svg';
import ExternalLinkIcon from 'common/img/open-in-rounded-inline.svg';
import Parser from 'html-react-parser';
import { referenceDictionary } from 'common/utils/referenceDictionary';
import { SectionLayout } from 'pages/instance/serverSettingsPage/common';
import { DeleteConfirmationModal } from 'components/deleteConfirmationModal';
import { addLicenceModal } from './addLicenceModal';
import styles from './premiumFeatures.scss';

const cx = classNames.bind(styles);

// ReportPortal's own support address, the same on every instance, with the subject the renewal
// request is filed under. Deliberately not the `Contact Us` footer link from Links & Branding,
// which points wherever the customer's own admin set it.
const RENEWAL_MAILTO = referenceDictionary.rpEmailRequestLicenceRenewal;

const messages = defineMessages({
  header: {
    id: 'PremiumFeatures.header',
    defaultMessage: 'Premium Features',
  },
  emptyState: {
    id: 'PremiumFeatures.emptyState',
    defaultMessage:
      'Premium plugins need a license to install. Add the customer ID and license key delivered' +
      ' with your purchase.',
  },
  addLicence: {
    id: 'PremiumFeatures.addLicence',
    defaultMessage: 'Add License',
  },
  customerId: {
    id: 'PremiumFeatures.customerId',
    defaultMessage: 'Customer ID',
  },
  licenceKey: {
    id: 'PremiumFeatures.licenceKey',
    defaultMessage: 'License key',
  },
  requestRenewal: {
    id: 'PremiumFeatures.requestRenewal',
    defaultMessage: 'Request License Renewal',
  },
  removeTitle: {
    id: 'PremiumFeatures.removeTitle',
    defaultMessage: 'Delete License',
  },
  // Opens on what is removed, then what keeps running, then what stops until a licence is back.
  removeConsequence: {
    id: 'PremiumFeatures.removeConsequence',
    defaultMessage:
      'The customer ID and license key will be removed from this instance. Already installed' +
      ' premium plugins will keep running. Install and upgrade stay blocked until you add a' +
      ' license again.',
  },
  deleteHint: {
    id: 'PremiumFeatures.deleteHint',
    defaultMessage: 'Delete license',
  },
  // The stored key is never returned by any endpoint, so the card shows that it is held rather
  // than pretending to show it.
  keyMasked: {
    id: 'PremiumFeatures.keyMasked',
    defaultMessage: '••••••••••••',
  },
});

/**
 * The instance's marketplace licence, on the tab that carries the instance's other capabilities.
 *
 * <p>Three states and no fourth: nothing configured, the dialog, and the saved licence. There is
 * no edit — a row offering one would imply the key can be read back, and it cannot; replacing a
 * licence is delete then add. There is also no tier or expiry: the endpoint answers only whether
 * a licence is stored and the customer ID, and entitlement is checked at artifact download.
 *
 * <p>Saves and deletes are confirmed by toasts, raised by the requests themselves; nothing is
 * reported inline here.
 *
 * <p>Admin-only, matching PUT/GET/DELETE /v1/plugins/licence — for anyone else the section is not
 * rendered at all rather than shown disabled.
 */
export const PremiumFeatures = ({
  isAdmin,
  configured = false,
  customerId = null,
  fetching = false,
  loading = false,
  onSubmit = () => {},
  onRemove = () => {},
  showModal = () => {},
}) => {
  const { formatMessage } = useIntl();

  if (!isAdmin) {
    return null;
  }

  const openAddLicence = () => showModal(addLicenceModal({ onSubmit }));

  // The product's new confirmation dialog, with the danger button: the key is write-only, so
  // nothing here can be undone.
  const confirmRemoval = () =>
    showModal({
      id: 'deleteLicenceModal',
      component: (
        <DeleteConfirmationModal
          title={formatMessage(messages.removeTitle)}
          description={formatMessage(messages.removeConsequence)}
          onConfirm={onRemove}
        />
      ),
    });

  const renderLicence = () =>
    configured ? (
      <>
        {/* Two columns and a delete control. No edit, deliberately — see the class comment. */}
        <div className={cx('licence-card')} data-automation-id="licenceCard">
          <div className={cx('column')}>
            <span className={cx('label')}>{formatMessage(messages.customerId)}</span>
            <span className={cx('value')} data-automation-id="licenceCustomerId">
              {customerId || ''}
            </span>
          </div>
          <div className={cx('column')}>
            <span className={cx('label')}>{formatMessage(messages.licenceKey)}</span>
            <span className={cx('value', 'masked')}>{formatMessage(messages.keyMasked)}</span>
          </div>
          <button
            type="button"
            className={cx('delete')}
            disabled={loading}
            title={formatMessage(messages.deleteHint)}
            aria-label={formatMessage(messages.deleteHint)}
            data-automation-id="removeLicence"
            onClick={confirmRemoval}
          >
            {Parser(BinIcon)}
          </button>
        </div>
        {/* Only where a licence exists: there is nothing to renew before there is a key, and
            that state offers Add License instead. */}
        <div className={cx('renewal')}>
          <a
            className={cx('renewal-link')}
            href={RENEWAL_MAILTO}
            data-automation-id="requestLicenceRenewal"
          >
            <span>{formatMessage(messages.requestRenewal)}</span>
            {Parser(ExternalLinkIcon)}
          </a>
        </div>
      </>
    ) : (
      <div className={cx('empty-state')} data-automation-id="licenceEmptyState">
        <p className={cx('empty-message')}>{formatMessage(messages.emptyState)}</p>
        <Button
          variant="ghost"
          disabled={loading}
          data-automation-id="addLicence"
          onClick={openAddLicence}
        >
          {formatMessage(messages.addLicence)}
        </Button>
      </div>
    );

  return (
    <SectionLayout header={formatMessage(messages.header)}>
      <div className={cx('premium-features')} data-automation-id="premiumFeatures">
        {/* Until the GET answers, "no licence" and "not asked yet" look the same, so neither is
            shown. */}
        {fetching ? (
          <div className={cx('loader')} data-automation-id="licenceLoader">
            <BubblesLoader />
          </div>
        ) : (
          renderLicence()
        )}
      </div>
    </SectionLayout>
  );
};

PremiumFeatures.propTypes = {
  isAdmin: PropTypes.bool.isRequired,
  configured: PropTypes.bool,
  customerId: PropTypes.string,
  /** The licence is being read; a loader stands in for the row. */
  fetching: PropTypes.bool,
  /** A save or delete is in flight. */
  loading: PropTypes.bool,
  onSubmit: PropTypes.func,
  onRemove: PropTypes.func,
  /** Raises the app's dialogs. A prop rather than a dispatch of its own, so this stays a component
   * that renders what it is given. */
  showModal: PropTypes.func,
};
