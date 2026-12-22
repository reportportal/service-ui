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

import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { useIntl } from 'react-intl';
import { InstancesListItem } from './instancesListItem';
import styles from './instancesList.scss';

const cx = classNames.bind(styles);

// in the app language, as the rest of the page; a missing or unreadable date says nothing
export const formatCreationDate = (formatDate, value) =>
  value == null || Number.isNaN(new Date(value).getTime())
    ? ''
    : formatDate(value, { day: 'numeric', month: 'short', year: 'numeric' });

export const InstancesList = ({
  items,
  title,
  description,
  onItemClick,
  disabled,
  disabledHint,
  blocked,
  testConnection,
  switchedOff,
}) => {
  const { formatDate } = useIntl();
  const onClick = (item) => {
    onItemClick({ ...item, blocked }, item.name ?? '');
  };

  return (
    <div className={cx('instances-list-wrapper')}>
      <h3 className={cx('instances-list-title')}>{title}</h3>
      {description && (
        <p
          className={cx('instances-list-description')}
          data-automation-id="instancesListDescription"
        >
          {description}
        </p>
      )}
      {disabled && <p className={cx('instances-disabled-hint')}>{disabledHint}</p>}
      <ul className={cx('instances-list')}>
        {items.map((item) => (
          <InstancesListItem
            key={item.id}
            id={item.id}
            disabled={disabled}
            data={item}
            title={item.name}
            creator={item.creator}
            creationInfo={formatCreationDate(formatDate, item.creationDate)}
            onClick={onItemClick ? () => onClick(item) : null}
            testConnection={testConnection}
            switchedOff={switchedOff}
          />
        ))}
      </ul>
    </div>
  );
};

InstancesList.propTypes = {
  items: PropTypes.array.isRequired,
  title: PropTypes.string.isRequired,
  /** A line under the heading saying where these integrations apply. */
  description: PropTypes.string,
  /** Null leaves the cards to be read only, not opened. */
  onItemClick: PropTypes.func,
  disabled: PropTypes.bool,
  disabledHint: PropTypes.string,
  blocked: PropTypes.bool,
  /** Passed to every card; see InstancesListItem. */
  testConnection: PropTypes.func,
  /** The plugin is switched off; every card says so. */
  switchedOff: PropTypes.bool,
};

InstancesList.defaultProps = {
  disabled: false,
  disabledHint: '',
  description: null,
  blocked: false,
  testConnection: null,
  switchedOff: false,
  onItemClick: null,
};
