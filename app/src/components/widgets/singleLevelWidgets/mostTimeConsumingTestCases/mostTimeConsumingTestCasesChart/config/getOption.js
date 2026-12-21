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

import {
  COLOR_ALMOST_BLACK,
  COLOR_CHART_AXIS_LINE,
  COLOR_CHART_FAILED,
  COLOR_CHART_PASSED,
  COLOR_CHART_SKIPPED,
  COLOR_TEXT_SECONDARY,
} from 'common/constants/colors';
import {
  getTimeType,
  convertSecondsToMilliseconds,
  getNiceTickStep,
} from 'components/widgets/common/utils';
import {
  buildTooltipFormatter,
  CHART_TOOLTIP_SHELL,
} from 'components/widgets/common/echarts/configHelpers';
import { messages } from 'components/widgets/common/messages';
import { CHART_FONT_FAMILY, DURATION } from 'components/widgets/common/constants';
import { STACKED_BAR_EMPHASIS } from '../../../charts/common/stackedBarSeries';
import { buildItemTooltip } from '../../../charts/common/echartsAxisBuilders';
import { MostTimeConsumingTestCasesTooltip } from './mostTimeConsumingTestCasesTooltip';
import { calculateTooltipParams } from './utils';

const AXIS_LABEL_STYLE = {
  fontFamily: CHART_FONT_FAMILY,
  fontWeight: 400,
  fontSize: 12,
  lineHeight: 16,
  color: COLOR_ALMOST_BLACK,
};
const AXIS_TITLE_STYLE = {
  ...AXIS_LABEL_STYLE,
  color: COLOR_TEXT_SECONDARY,
};

const DISPLAY_TICK_STEP = 0.1;
const VALUE_AXIS_TICKS_COUNT = 10;
const BAR_END_RADIUS = [0, 2, 2, 0];
const STATUS_BAR_COLORS = {
  PASSED: COLOR_CHART_PASSED,
  FAILED: COLOR_CHART_FAILED,
  SKIPPED: COLOR_CHART_SKIPPED,
};

const formatDurationTick = (value, timeTypeValue) => (Number(value) / timeTypeValue).toFixed(2);

const isOnInterval = (value, interval) => {
  const steps = value / interval;
  return Math.abs(steps - Math.round(steps)) < 1e-6;
};

const prepareChartData = (content) => {
  const chartData = [DURATION];
  let maxDuration = 0;
  const itemsData = content.map((item) => {
    const duration = convertSecondsToMilliseconds(item.duration);
    maxDuration = Math.max(maxDuration, duration);
    chartData.push(duration);

    return { ...item, duration };
  });

  return {
    timeType: getTimeType(maxDuration),
    chartData,
    itemsData,
  };
};

export const getOption = ({ content, isPreview, formatMessage }) => {
  const { timeType, chartData, itemsData = [] } = prepareChartData(content || []);
  const values = chartData.slice(1).map(Number);
  const categories = itemsData.map((_, index) => String(index));
  const maxValue = Math.max(0, ...values.filter(Number.isFinite));
  const valueAxisInterval =
    maxValue > 0
      ? getNiceTickStep(maxValue, VALUE_AXIS_TICKS_COUNT)
      : timeType.value * DISPLAY_TICK_STEP;

  const seriesData = values.map((value, index) => {
    const status = itemsData[index]?.status;

    return {
      value,
      itemStyle: {
        color: STATUS_BAR_COLORS[status] || COLOR_CHART_SKIPPED,
      },
    };
  });

  return {
    textStyle: AXIS_LABEL_STYLE,
    grid: {
      top: 0,
      left: 0,
      right: isPreview ? 0 : 8,
      bottom: isPreview ? 0 : 40,
      containLabel: false,
    },
    xAxis: {
      type: 'value',
      show: !isPreview,
      min: 0,
      max: maxValue > 0 ? maxValue : undefined,
      interval: valueAxisInterval,
      name: isPreview ? undefined : formatMessage(messages[timeType.type]),
      nameLocation: 'middle',
      nameGap: 24,
      nameTextStyle: AXIS_TITLE_STYLE,
      axisLabel: {
        ...AXIS_LABEL_STYLE,
        margin: 4,
        alignMinLabel: 'left',
        alignMaxLabel: 'right',
        formatter: (value) =>
          isOnInterval(value, valueAxisInterval) ? formatDurationTick(value, timeType.value) : '',
      },
      axisLine: {
        show: true,
        lineStyle: {
          color: COLOR_CHART_AXIS_LINE,
          width: 1,
        },
      },
      axisTick: {
        show: false,
      },
      splitLine: {
        show: false,
      },
    },
    yAxis: {
      type: 'category',
      show: !isPreview,
      data: categories,
      inverse: true,
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
        alignWithLabel: true,
      },
      axisLabel: {
        show: false,
      },
      splitLine: {
        show: !isPreview,
        showMinLine: false,
        showMaxLine: false,
        // with the min line hidden the index counts from the second boundary: lines go above rows 3, 5, 7 ...
        interval: (index) => index % 2 === 1,
        lineStyle: {
          color: COLOR_CHART_AXIS_LINE,
          width: 1,
        },
      },
    },
    tooltip: {
      ...buildItemTooltip({
        show: !isPreview,
        formatter: buildTooltipFormatter(
          MostTimeConsumingTestCasesTooltip,
          calculateTooltipParams,
          { itemsData, formatMessage },
        ),
      }),
      ...CHART_TOOLTIP_SHELL,
    },
    legend: {
      show: false,
    },
    series: [
      {
        id: DURATION,
        name: DURATION,
        type: 'bar',
        data: seriesData,
        barWidth: '80%',
        barCategoryGap: '20%',
        itemStyle: { borderRadius: BAR_END_RADIUS },
        emphasis: STACKED_BAR_EMPHASIS,
      },
    ],
    customData: {
      itemsData,
      timeType,
    },
  };
};
