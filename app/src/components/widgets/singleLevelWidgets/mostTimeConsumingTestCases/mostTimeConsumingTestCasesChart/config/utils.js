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

import { defineMessages } from 'react-intl';
import classNames from 'classnames/bind';
import moment from 'moment';
import { TOOLTIP_DATE_FORMAT } from '../../../charts/common/trendLineChart/trendChartDesignStyles';
import styles from '../mostTimeConsumingTestCasesChart.scss';

const cx = classNames.bind(styles);

const localMessages = defineMessages({
  duration: {
    id: 'MostTimeConsumingTestCasesChart.duration',
    defaultMessage: 'Duration:',
  },
});

export const calculateTooltipParams = (data, color, customProps) => {
  const { itemsData, formatMessage } = customProps;
  const { name, duration, startTime } = itemsData[data[0].index];

  return {
    itemName: name,
    duration,
    date: moment(startTime).format(TOOLTIP_DATE_FORMAT),
    durationLabel: formatMessage(localMessages.duration),
    wrapperClassName: cx('tooltip'),
  };
};
