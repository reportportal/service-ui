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
import { useIntl, defineMessages } from 'react-intl';
import {
  COLOR_CHART_HEALTH_BURGUNDY,
  COLOR_CHART_HEALTH_CHERRY,
  COLOR_CHART_HEALTH_DEEP_RED,
  COLOR_CHART_HEALTH_DULL_RED,
  COLOR_CHART_HEALTH_DULL_GREEN,
  COLOR_CHART_PASSED,
} from 'common/constants/colors';
import { MAX_PASSING_RATE_VALUE } from '../constants';
import styles from './componentHealthCheckColorScheme.scss';

const cx = classNames.bind(styles);

const FAILED_COLORS = [
  COLOR_CHART_HEALTH_BURGUNDY,
  COLOR_CHART_HEALTH_CHERRY,
  COLOR_CHART_HEALTH_DEEP_RED,
  COLOR_CHART_HEALTH_DULL_RED,
];
const PASSED_COLORS = [COLOR_CHART_HEALTH_DULL_GREEN, COLOR_CHART_PASSED];
const MAX_PASSED_COLORS = [COLOR_CHART_PASSED];

const SchemeBar = ({ colors }) => (
  <div className={cx('scheme-bar')}>
    {colors.map((color) => (
      <span key={color} className={cx('scheme-segment')} style={{ backgroundColor: color }} />
    ))}
  </div>
);
SchemeBar.propTypes = {
  colors: PropTypes.arrayOf(PropTypes.string).isRequired,
};

const messages = defineMessages({
  minPassingRateValueMessage: {
    id: 'ComponentHealthCheckChartColorScheme.minPassingRateValueMessage',
    defaultMessage: 'less than {value}%',
  },
  maxPassingRateValueMessage: {
    id: 'ComponentHealthCheckChartColorScheme.maxPassingRateValueMessage',
    defaultMessage: '{value} - 100%',
  },
});

export const ComponentHealthCheckColorScheme = ({ passingRate = null }) => {
  const { formatMessage } = useIntl();
  const isMaxPassingRate = passingRate === MAX_PASSING_RATE_VALUE;

  return (
    <div className={cx('container')}>
      <div className={cx('item')}>
        <SchemeBar colors={FAILED_COLORS} />
        <span className={cx('scheme-message')}>
          {formatMessage(messages.minPassingRateValueMessage, { value: passingRate - 1 })}
        </span>
      </div>
      <div className={cx('item')}>
        <SchemeBar colors={isMaxPassingRate ? MAX_PASSED_COLORS : PASSED_COLORS} />
        <span className={cx('scheme-message')}>
          {isMaxPassingRate
            ? '100%'
            : formatMessage(messages.maxPassingRateValueMessage, { value: passingRate })}
        </span>
      </div>
    </div>
  );
};
ComponentHealthCheckColorScheme.propTypes = {
  passingRate: PropTypes.number,
};
