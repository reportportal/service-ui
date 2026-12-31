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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { GhostButton } from 'components/buttons/ghostButton';
import styles from './lazyComponentError.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  error: {
    id: 'Common.errorOccurredTryAgain',
    defaultMessage: 'An error occurred. Please try again later.',
  },
  tryAgain: {
    id: 'Widget.tryAgain',
    defaultMessage: 'Try again',
  },
});

export const LazyComponentError = ({ retry }) => {
  const { formatMessage } = useIntl();

  return (
    <div className={cx('lazy-component-error')} role="alert">
      <p className={cx('message')}>{formatMessage(messages.error)}</p>
      <GhostButton onClick={retry}>{formatMessage(messages.tryAgain)}</GhostButton>
    </div>
  );
};
LazyComponentError.propTypes = {
  retry: PropTypes.func.isRequired,
};
