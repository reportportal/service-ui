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
import { SystemMessage } from '@reportportal/ui-kit';
import styles from './registryOfflineAlert.scss';

const cx = classNames.bind(styles);

// The registry address is deliberately not named, and this used to name it. ADR-004 lets an
// enterprise point the instance at its own registry, so a literal host is least useful to exactly
// the customers most likely to see this alert — theirs is not an address anyone recognises, and
// printing it invites a reader to check the wrong thing. The configured address is in settings,
// where an operator who wants it already knows to look.
const messages = defineMessages({
  header: {
    id: 'RegistryOfflineAlert.header',
    defaultMessage: 'The plugin registry could not be reached',
  },
  address: {
    id: 'RegistryOfflineAlert.unknownHost',
    defaultMessage: 'The configured registry address did not answer.',
  },
  // The reviewed copy, plus the two things it does not say and this page needs. FR-A-04 requires
  // the all-clear caveat: nothing marketplace-derived is retained while the registry is
  // unreachable, so every row goes clean and a reader would otherwise take that for good news.
  // And the hand upload is the escape valve for exactly this situation, so it is worth naming
  // while the rest of the page is refusing to do anything.
  body: {
    id: 'RegistryOfflineAlert.body',
    defaultMessage:
      'Installed plugins keep running. Available plugins are not listed, and nothing can be installed, upgraded or downgraded until the connection returns. No advisory, block or removal can be checked either, so the absence of warnings below is not an all-clear. Uploading a plugin .jar by hand still works. Refresh the page to check again.',
  },
  // State. Registry Offline (27358:14115): the same fact, told about the one plugin on its page
  pluginHeader: {
    id: 'RegistryOfflineAlert.pluginHeader',
    defaultMessage: "Can't connect to the plugin marketplace",
  },
  pluginBody: {
    id: 'RegistryOfflineAlert.pluginBody',
    defaultMessage:
      'The plugin keeps running on {version}. Until the connection returns, nothing can be'
      + ' upgraded, downgraded or reinstalled from the marketplace — a .jar you already have can'
      + ' still be uploaded manually. No marketplace warnings can be checked either, so none'
      + ' showing is not an all-clear.',
  },
});

export const RegistryOfflineAlert = ({ pluginVersion = null }) => {
  const { formatMessage } = useIntl();

  return (
    <div className={cx('registry-offline-alert')} data-automation-id="registryOfflineAlert">
      {pluginVersion ? (
        <SystemMessage mode="warning" header={formatMessage(messages.pluginHeader)}>
          {formatMessage(messages.pluginBody, { version: pluginVersion })}
        </SystemMessage>
      ) : (
        <SystemMessage mode="warning" header={formatMessage(messages.header)}>
          {formatMessage(messages.address)} {formatMessage(messages.body)}
        </SystemMessage>
      )}
    </div>
  );
};

RegistryOfflineAlert.propTypes = {
  /** The version an installed plugin runs: the alert is then about that plugin, not the catalogue. */
  pluginVersion: PropTypes.string,
};

