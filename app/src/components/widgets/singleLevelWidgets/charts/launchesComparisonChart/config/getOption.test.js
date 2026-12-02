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
  COLOR_CHART_AXIS_LINE,
  COLOR_CHART_FAILED,
  COLOR_CHART_PASSED,
  COLOR_CHART_SKIPPED,
  COLOR_TEXT_SECONDARY,
} from 'common/constants/colors';
import { getOption, getYAxisInterval } from './getOption';
import { calculateTooltipParams } from './utils';
import { sampleContent, sampleContentFields } from './fixtures/sampleContent';

const formatMessage = (msg) => msg.defaultMessage || msg.id;
const defectTypes = {};

const buildOption = (params = {}) =>
  getOption({
    content: sampleContent,
    contentFields: sampleContentFields,
    isPreview: false,
    formatMessage,
    defectTypes,
    onChartClick: jest.fn(),
    ...params,
  });

describe('launchesComparisonChart getOption', () => {
  test('builds one grouped bar series per status, ordered and colored like the legend', () => {
    const option = buildOption();

    expect(option.series.map(({ id, data }) => ({ id, data }))).toEqual([
      { id: 'statistics$executions$skipped', data: [0, 10] },
      { id: 'statistics$executions$failed', data: [40, 15] },
      { id: 'statistics$executions$passed', data: [60, 75] },
    ]);
    option.series.forEach((series) => {
      expect(series).toMatchObject({
        type: 'bar',
        barCategoryGap: '45%',
        barGap: '8%',
        barMinHeight: 1,
      });
      expect(series.barWidth).toBeUndefined();
      expect(series.stack).toBeUndefined();
    });
    expect(option.customData.legendItems).toEqual([
      'statistics$executions$skipped',
      'statistics$executions$failed',
      'statistics$executions$passed',
    ]);
    expect(option.xAxis).toMatchObject({ type: 'category', data: ['#1', '#2'], show: true });
    expect(option.yAxis).toMatchObject({
      type: 'value',
      min: 0,
      max: 100,
      interval: 10,
      show: true,
    });
    expect(option.tooltip).toEqual(
      expect.objectContaining({ trigger: 'item', formatter: expect.any(Function), show: true }),
    );
  });

  test('uses the DS 6 chart colors and rounds the bar tops', () => {
    const option = buildOption();

    expect(option.customData.colors).toMatchObject({
      statistics$executions$passed: COLOR_CHART_PASSED,
      statistics$executions$failed: COLOR_CHART_FAILED,
      statistics$executions$skipped: COLOR_CHART_SKIPPED,
    });
    option.series.forEach((series) => {
      expect(series.itemStyle).toEqual({
        color: option.customData.colors[series.id],
        borderRadius: [2, 2, 0, 0],
      });
    });
  });

  test('styles axes, gridlines and the axis title per DS 6', () => {
    const option = buildOption();

    expect(option.xAxis.axisLine.show).toBe(false);
    expect(option.xAxis.axisTick.show).toBe(false);
    expect(option.yAxis.splitLine.showMinLine).toBe(false);
    expect(option.xAxis.axisLabel).toMatchObject({ fontFamily: 'Roboto', fontSize: 12, margin: 4 });
    expect(option.yAxis.axisLabel).toMatchObject({ fontFamily: 'Roboto', fontSize: 12, margin: 8 });
    expect(option.yAxis.name).toBe('% of test cases');
    expect(option.yAxis.nameGap).toBe(46);
    expect(option.yAxis.nameTextStyle.color).toBe(COLOR_TEXT_SECONDARY);
    expect(option.yAxis.splitLine.lineStyle).toEqual({ color: COLOR_CHART_AXIS_LINE, width: 1 });
    expect(option.yAxis.axisLine.show).toBe(false);
  });

  test('uses the dark tooltip shell kept inside the widget', () => {
    const option = buildOption();

    expect(option.tooltip.confine).toBe(true);
    expect(option.tooltip.backgroundColor).toBe('transparent');
    expect(option.tooltip.extraCssText).toContain('max-width: min(300px, 100%)');
  });

  test('starts the plot below the measured legend, 1px further for a one-row legend', () => {
    expect(buildOption().grid).toMatchObject({
      top: 33,
      left: 64,
      right: 8,
      bottom: 24,
      outerBoundsMode: 'none',
    });
    expect(buildOption({ legendHeight: 44 }).grid.top).toBe(58);
  });

  test('shows 11 y labels in the reference 620x420 widget and scales their count with height', () => {
    expect(buildOption({ size: { width: 572, height: 344 } }).yAxis.interval).toBe(10);
    expect(buildOption({ size: { width: 572, height: 200 } }).yAxis.interval).toBe(20);
    expect(buildOption({ size: { width: 572, height: 760 } }).yAxis.interval).toBe(5);
    expect(buildOption().yAxis.interval).toBe(10);
  });

  test('y interval always splits 0-100 into whole steps', () => {
    [80, 120, 170, 260, 344, 420, 520, 640, 900].forEach((height) => {
      expect(100 % getYAxisInterval(height)).toBe(0);
    });
    expect(getYAxisInterval(40)).toBe(50);
  });

  test('keeps a zero-value bar visible as a colored sliver, no post-render DOM patching', () => {
    const option = buildOption();

    const skippedSeries = option.series.find(
      (series) => series.id === 'statistics$executions$skipped',
    );

    expect(skippedSeries.data[0]).toBe(0);
    expect(skippedSeries.data[1]).toBe(10);
    expect(skippedSeries.barMinHeight).toBe(1);
    expect(skippedSeries.itemStyle.color).toBe(COLOR_CHART_SKIPPED);
  });

  test('hides axes and tooltip and collapses side padding in preview mode, keeping a small top/bottom gap', () => {
    const option = buildOption({ isPreview: true });

    expect(option.xAxis.show).toBe(false);
    expect(option.yAxis.show).toBe(false);
    expect(option.yAxis.name).toBeUndefined();
    expect(option.tooltip.show).toBe(false);
    expect(option.grid).toMatchObject({ top: 8, left: 0, right: 0, bottom: 8 });
  });

  test('disables hover in preview mode', () => {
    const option = buildOption({ isPreview: true });

    option.series.forEach((series) => {
      expect(series.silent).toBe(true);
      expect(series.emphasis).toEqual({ disabled: true });
    });
  });

  test('lightens the hovered bar outside preview', () => {
    const option = buildOption();

    option.series.forEach((series) => {
      expect(series.emphasis).toEqual({ focus: 'none', itemStyle: { opacity: 0.75 } });
    });
  });

  test('drops unchecked statuses from the series so ECharts regrows the remaining bars, instead of just hiding them at a fixed width', () => {
    const option = buildOption({ uncheckedLegendItems: ['statistics$executions$skipped'] });

    expect(option.series.map((series) => series.id)).toEqual([
      'statistics$executions$failed',
      'statistics$executions$passed',
    ]);
    // All three stay selectable in the legend even though one isn't plotted.
    expect(option.customData.legendItems).toEqual([
      'statistics$executions$skipped',
      'statistics$executions$failed',
      'statistics$executions$passed',
    ]);
  });

  test('keeps only room for the top axis label when the chart is not clickable (no legend)', () => {
    const option = buildOption({ onChartClick: undefined });

    expect(option.grid.top).toBe(8);
  });
});

describe('launchesComparisonChart calculateTooltipParams', () => {
  test('shows launch name, DS formatted start time and percent value', () => {
    const params = calculateTooltipParams(
      [{ index: 0, id: 'statistics$executions$failed', value: 15 }],
      () => '#000',
      {
        itemsData: [
          { name: 'Smoke regression', number: '25', startTime: new Date(2026, 10, 5, 9, 12) },
        ],
        formatMessage,
        defectTypes,
      },
    );

    expect(params).toMatchObject({
      itemName: 'Smoke regression #25',
      startTimeText: '05.11.2026, 09:12',
      itemCases: '15%',
      color: '#000',
      truncateName: true,
    });
  });

  test('accepts a digit-only epoch-ms start time', () => {
    const startTime = new Date(2026, 10, 5, 9, 12).getTime();
    const params = calculateTooltipParams(
      [{ index: 0, id: 'statistics$executions$failed', value: 9 }],
      () => '#000',
      {
        itemsData: [{ name: 'Smoke', number: '1', startTime: String(startTime) }],
        formatMessage,
        defectTypes,
      },
    );

    expect(params.startTimeText).toBe('05.11.2026, 09:12');
  });
});
