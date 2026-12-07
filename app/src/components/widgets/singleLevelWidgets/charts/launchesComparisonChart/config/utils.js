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

import moment from 'moment';
import classNames from 'classnames/bind';
import {
  TOOLTIP_DATE_FORMAT,
  toTimestamp,
} from '../../common/trendLineChart/trendChartDesignStyles';
import styles from '../launchesComparisonChart.scss';

const cx = classNames.bind(styles);

export const calculateTooltipParams = (data, color, customProps) => {
  const { itemsData, formatMessage, defectTypes } = customProps;
  const { index, id, value } = data[0];
  const { name, number, startTime } = itemsData[index];

  return {
    itemName: `${name} #${number}`,
    startTimeText: moment(toTimestamp(startTime)).format(TOOLTIP_DATE_FORMAT),
    itemCases: `${value}%`,
    color: color(id),
    wrapperClassName: cx('tooltip'),
    truncateName: true,
    issueStatNameProps: { itemName: id, defectTypes, noTotal: true, formatMessage },
  };
};
