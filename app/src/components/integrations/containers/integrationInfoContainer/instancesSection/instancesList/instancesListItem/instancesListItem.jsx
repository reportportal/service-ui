/*
 * Copyright 2019 EPAM Systems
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

import { useEffect, useState } from 'react';
import Parser from 'html-react-parser';
import PropTypes from 'prop-types';
import { useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { BubblesLoader } from '@reportportal/ui-kit';
import ArrowIcon from 'common/img/arrow-right-inline.svg';
import {
  IntegrationStatusBadge,
  IntegrationStatus,
} from 'pages/inside/common/integrations/integrationStatusBadge';
import { messages } from 'pages/inside/common/integrations/messages';
import styles from './instancesListItem.scss';

const cx = classNames.bind(styles);

const CONNECTION = {
  CHECKING: 'checking',
  CONNECTED: IntegrationStatus.CONNECTED,
  ERROR: IntegrationStatus.ERROR,
};

/**
 * Whether this integration answers its connection test, asked once when the card mounts — the
 * pattern Project Settings → Integrations uses for its cards. Nothing is stored: the badge says
 * what the check said just now. An explicit `false` or a failed request is a connection error.
 */
const useConnectionStatus = (id, testConnection) => {
  const enabled = Boolean(testConnection) && id != null;
  // the answer, kept with the question it answers, so a card that is asked again reads as checking
  const [answer, setAnswer] = useState(null);
  // Switched off, what was said before is not true any more and must not come back as the first
  // thing shown when it is switched on again. Reset while rendering, not in an effect.
  const [wasEnabled, setWasEnabled] = useState(enabled);
  if (enabled !== wasEnabled) {
    setWasEnabled(enabled);
    if (!enabled) {
      setAnswer(null);
    }
  }

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    let cancelled = false;
    const settle = (status) => {
      if (!cancelled) {
        setAnswer({ id, testConnection, status });
      }
    };
    testConnection(id)
      .then((result) => settle(result === false ? CONNECTION.ERROR : CONNECTION.CONNECTED))
      .catch(() => settle(CONNECTION.ERROR));

    return () => {
      cancelled = true;
    };
  }, [enabled, id, testConnection]);

  if (!enabled) {
    return null;
  }

  return answer?.id === id && answer.testConnection === testConnection
    ? answer.status
    : CONNECTION.CHECKING;
};

export const InstancesListItem = ({
  id,
  title,
  creator,
  creationInfo,
  onClick,
  disabled,
  testConnection,
  switchedOff,
}) => {
  const { formatMessage } = useIntl();
  const status = useConnectionStatus(id, testConnection);

  return (
    // eslint-disable-next-line
    <li
      className={cx('instances-list-item', { disabled, 'read-only': !onClick })}
      onClick={onClick || undefined}
    >
      <div className={cx('item-data')}>
        <div className={cx('title-row')}>
          <h4 className={cx('integration-name')}>{title}</h4>
          {status === CONNECTION.CHECKING && (
            <span className={cx('connection-checking')} data-automation-id="connectionChecking">
              <BubblesLoader />
            </span>
          )}
          {status && status !== CONNECTION.CHECKING && <IntegrationStatusBadge variant={status} />}
          {/* Installed. Disabled (27360:14619): the card says the plugin is off, not whether it
              connects — no check runs while it is off */}
          {switchedOff && <IntegrationStatusBadge variant={IntegrationStatus.DISABLED} />}
        </div>
        {/* the creator only: nothing on the wire says who changed it last, or when */}
        <span className={cx('creation-info')}>
          {creator && creationInfo
            ? formatMessage(messages.integrationCreatedByOn, { creator, creationInfo })
            : creator || creationInfo}
        </span>
      </div>
      {onClick && <div className={cx('arrow-control')}>{Parser(ArrowIcon)}</div>}
    </li>
  );
};

InstancesListItem.propTypes = {
  /** Null: the card is read only — no pointer, no arrow. */
  onClick: PropTypes.func,
  title: PropTypes.string.isRequired,
  creationInfo: PropTypes.string.isRequired,
  id: PropTypes.number,
  creator: PropTypes.string,
  disabled: PropTypes.bool,
  /** Opt-in: tests this integration's connection on mount and shows the result as a badge. */
  testConnection: PropTypes.func,
  /** The plugin is switched off: a grey Disabled tag in the badge slot. */
  switchedOff: PropTypes.bool,
};

InstancesListItem.defaultProps = {
  id: null,
  disabled: false,
  creator: '',
  testConnection: null,
  switchedOff: false,
  onClick: null,
};
