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
import { COLOR_CHART_AXIS_LINE, COLOR_CHART_Y_AXIS_TITLE } from 'common/constants/colors';
import { transformCategoryLabelByDefault } from 'components/widgets/common/utils';
import { getChartColor } from 'components/widgets/common/chartColors';
import {
  buildTooltipFormatter,
  CHART_TOOLTIP_SHELL,
} from 'components/widgets/common/echarts/configHelpers';
import { createBarSeries } from '../../common/stackedBarSeries';
import { buildCategoryXAxis, buildItemTooltip } from '../../common/echartsAxisBuilders';
import {
  AXIS_TITLE_STYLE,
  TICK_LABEL_STYLE,
} from '../../common/trendLineChart/trendChartDesignStyles';
import { IssueTypeStatTooltip } from '../../common/issueTypeStatTooltip';
import { LEGEND_CHART_GAP, LEGEND_DEFAULT_HEIGHT, LEGEND_SINGLE_ROW_EXTRA_GAP } from '../constants';
import { calculateTooltipParams } from './utils';

const messages = defineMessages({
  ofTestCases: {
    id: 'Widgets.ofTestCases',
    defaultMessage: 'of test cases',
  },
});

const TOTAL_EXECUTIONS_KEY = 'statistics$executions$total';

const GRID_LEFT = 64;
const GRID_RIGHT = 8;
const GRID_BOTTOM = 24;
const Y_AXIS_NAME_GAP = 46;
const Y_LABEL_MARGIN = 8;
const X_LABEL_MARGIN = 4;
// without the legend the top label ("100") still needs half of its line height above the plot
const GRID_TOP_NO_LEGEND = 8;
const PREVIEW_GRID_GAP = 8;
const BAR_TOP_RADIUS = [2, 2, 0, 0];
const BAR_GAP = '8%';
const BAR_CATEGORY_GAP = '45%';

const Y_AXIS_MAX = 100;
// DS 6: 11 y labels in a 620x420 widget, whose chart is 344px tall (minus header and padding)
const REFERENCE_CHART_HEIGHT = 344;
const REFERENCE_Y_INTERVALS = 10;
const MIN_Y_INTERVALS = 2;
const Y_STEPS = [5, 10, 20, 25, 50];

export const getYAxisInterval = (chartHeight) => {
  if (!chartHeight) return Y_AXIS_MAX / REFERENCE_Y_INTERVALS;
  const intervalsCount = Math.max(
    MIN_Y_INTERVALS,
    Math.round((chartHeight / REFERENCE_CHART_HEIGHT) * REFERENCE_Y_INTERVALS),
  );
  const step = Y_AXIS_MAX / intervalsCount;

  return Y_STEPS.find((niceStep) => niceStep >= step) ?? Y_AXIS_MAX / MIN_Y_INTERVALS;
};

const getGridTop = ({ isPreview, withLegend, legendHeight }) => {
  if (isPreview) return PREVIEW_GRID_GAP;
  if (!withLegend) return GRID_TOP_NO_LEGEND;
  const isSingleRow = legendHeight < LEGEND_DEFAULT_HEIGHT * 2;

  return legendHeight + LEGEND_CHART_GAP + (isSingleRow ? LEGEND_SINGLE_ROW_EXTRA_GAP : 0);
};

export const getOption = ({
  content,
  contentFields,
  isPreview,
  formatMessage,
  defectTypes,
  onChartClick,
  uncheckedLegendItems = [],
  legendHeight = LEGEND_DEFAULT_HEIGHT,
  size,
}) => {
  const itemsData = [];
  const dataByName = {};
  const colors = {};

  contentFields.forEach((key) => {
    dataByName[key] = [];
    colors[key] = getChartColor(key, defectTypes);
  });

  content.forEach((item) => {
    itemsData.push({
      id: item.id,
      name: item.name,
      number: item.number,
      startTime: item.startTime,
    });
    contentFields.forEach((key) => {
      dataByName[key].push(Number(item.values[key] || 0));
    });
  });

  const itemNames = contentFields.filter((key) => key !== TOTAL_EXECUTIONS_KEY).reverse();
  // Unlike a stacked chart, these bars are grouped side by side, so how many
  // are checked changes how wide each one should be — dropping unchecked
  // ones here (rather than only toggling their series' visibility) lets
  // ECharts redistribute the freed-up width across what's left, instead of
  // leaving the remaining bars stuck at a fixed size.
  const plottedItemNames = itemNames.filter((name) => !uncheckedLegendItems.includes(name));
  const categories = itemsData.map(transformCategoryLabelByDefault);

  return {
    color: plottedItemNames.map((name) => colors[name]),
    textStyle: TICK_LABEL_STYLE,
    grid: {
      top: getGridTop({ isPreview, withLegend: Boolean(onChartClick), legendHeight }),
      left: isPreview ? 0 : GRID_LEFT,
      right: isPreview ? 0 : GRID_RIGHT,
      bottom: isPreview ? PREVIEW_GRID_GAP : GRID_BOTTOM,
      containLabel: false,
      outerBoundsMode: 'none',
    },
    xAxis: {
      ...buildCategoryXAxis({
        show: !isPreview,
        data: categories,
        showAxisLine: false,
      }),
      axisLabel: {
        ...TICK_LABEL_STYLE,
        margin: X_LABEL_MARGIN,
        interval: 0,
        hideOverlap: true,
      },
    },
    yAxis: {
      type: 'value',
      show: !isPreview,
      min: 0,
      max: Y_AXIS_MAX,
      interval: getYAxisInterval(size?.height),
      ...(isPreview
        ? {}
        : {
            name: `% ${formatMessage(messages.ofTestCases)}`,
            nameLocation: 'middle',
            nameGap: Y_AXIS_NAME_GAP,
            nameRotate: 90,
            nameTextStyle: { ...AXIS_TITLE_STYLE, color: COLOR_CHART_Y_AXIS_TITLE },
          }),
      axisLabel: { ...TICK_LABEL_STYLE, margin: Y_LABEL_MARGIN, hideOverlap: true },
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: {
        show: !isPreview,
        showMinLine: false,
        lineStyle: { color: COLOR_CHART_AXIS_LINE, width: 1 },
      },
    },
    tooltip: {
      ...buildItemTooltip({
        show: !isPreview,
        formatter: buildTooltipFormatter(IssueTypeStatTooltip, calculateTooltipParams, {
          itemsData,
          formatMessage,
          defectTypes,
        }),
      }),
      ...CHART_TOOLTIP_SHELL,
    },
    legend: {
      show: false,
    },
    series: createBarSeries(plottedItemNames, dataByName, colors, {
      barMinHeight: 1,
      // No fixed width: a fixed pixel doesn't fit the tiny preview thumbnail
      // once there's more than a couple of launches, and it also doesn't let
      // bars grow back to fill the freed-up space when items get unchecked
      // above — auto-dividing the category slot handles both.
      barCategoryGap: BAR_CATEGORY_GAP,
      barGap: BAR_GAP,
      silent: isPreview,
      itemStyle: { borderRadius: BAR_TOP_RADIUS },
    }),
    customData: {
      itemsData,
      colors,
      legendItems: itemNames,
    },
  };
};
