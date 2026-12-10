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
} from 'common/constants/colors';
import { getOption, getAxesUpdate } from './getOption';
import { sampleLaunchContent, sampleTimelineContent } from './fixtures/sampleContent';

const formatMessage = (msg) => msg.defaultMessage || msg.id;

describe('testCasesGrowthTrendChart getOption', () => {
  test('builds stacked offset + bar series with growth colors', () => {
    const option = getOption({
      content: sampleLaunchContent,
      isPreview: false,
      formatMessage,
      isTimeline: false,
    });

    expect(option.series).toHaveLength(3);
    expect(option.series[0]).toMatchObject({
      id: 'offset',
      type: 'bar',
      stack: 'total',
      data: [15, 17, 17],
      barWidth: '60%',
      barCategoryGap: '40%',
    });
    expect(option.series[1]).toMatchObject({
      id: 'bar',
      type: 'bar',
      stack: 'total',
      barWidth: '60%',
      barCategoryGap: '40%',
      emphasis: {
        focus: 'none',
        itemStyle: { opacity: 0.75 },
      },
    });
    expect(option.series[1].data).toEqual([
      {
        value: 5,
        itemStyle: { color: COLOR_CHART_PASSED, borderRadius: [2, 2, 0, 0] },
      },
      {
        value: 3,
        itemStyle: { color: COLOR_CHART_FAILED, borderRadius: [0, 0, 2, 2] },
      },
      {
        value: 0,
        itemStyle: {
          color: 'rgba(0,0,0,0)',
        },
      },
    ]);
    expect(option.series[2]).toMatchObject({
      id: 'zeroDelta',
      type: 'custom',
      data: [
        [0, 15, 5],
        [1, 17, 3],
        [2, 17, 0],
      ],
      clip: false,
    });
    expect(option.xAxis).toMatchObject({
      type: 'category',
      data: ['#1', '#2', '#3'],
      show: true,
      axisLine: { show: true, lineStyle: { color: COLOR_CHART_AXIS_LINE, width: 1 } },
      axisTick: { show: false },
    });
    expect(option.yAxis).toMatchObject({
      type: 'value',
      name: 'cases',
      min: 0,
      interval: 2,
      show: true,
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: {
        show: true,
        lineStyle: { color: COLOR_CHART_AXIS_LINE, width: 1, type: 'solid' },
      },
    });
    expect(option.tooltip).toEqual(
      expect.objectContaining({ trigger: 'item', formatter: expect.any(Function), show: true }),
    );
    expect(option.series[0]).toMatchObject({ silent: true });
    expect(option.customData.positiveTrend).toEqual([true, false, true]);
  });

  test('hides axes and tooltip and collapses padding in preview mode', () => {
    const option = getOption({
      content: sampleLaunchContent,
      isPreview: true,
      formatMessage,
      isTimeline: false,
    });

    expect(option.xAxis.show).toBe(false);
    expect(option.yAxis.show).toBe(false);
    expect(option.tooltip.show).toBe(false);
    expect(option.series[1].label.show).toBe(false);
    expect(option.grid).toMatchObject({ top: 0, left: 0, right: 0, bottom: 0 });
  });

  test('timeline mode maps dates and negative deltas', () => {
    const option = getOption({
      content: sampleTimelineContent,
      isPreview: false,
      formatMessage,
      isTimeline: true,
    });

    expect(option.series[0].data).toEqual([40, 46]);
    expect(option.series[1].data.map((item) => item.value)).toEqual([10, 4]);
    expect(option.series[1].data[0].itemStyle.color).toBe(COLOR_CHART_PASSED);
    expect(option.series[1].data[1].itemStyle.color).toBe(COLOR_CHART_FAILED);
    expect(option.xAxis.data).toHaveLength(2);
    expect(option.xAxis.data[0]).toBe('01.01');
    expect(option.customData.itemsData).toEqual([{ date: '2021-01-01' }, { date: '2021-01-02' }]);
    expect(option.series.some((series) => series.id === 'zeroDelta')).toBe(false);
  });

  test('bar labels show signed delta on the label step', () => {
    const option = getOption({
      content: sampleLaunchContent,
      isPreview: false,
      formatMessage,
      isTimeline: false,
    });

    const { formatter } = option.series[1].label;
    expect(formatter({ dataIndex: 0, value: 5 })).toBe('5');
    expect(formatter({ dataIndex: 1, value: 3 })).toBe('-3');
    expect(formatter({ dataIndex: 2, value: 0 })).toBe('0');
  });

  test('zero-delta draws a 1px custom line on the stack-top y (not barMinHeight)', () => {
    const option = getOption({
      content: [
        {
          id: 'launch-z',
          name: 'Demo',
          number: '1',
          startTime: '1609459200000',
          values: {
            delta: '0',
            statistics$executions$total: '30',
          },
        },
      ],
      isPreview: false,
      formatMessage,
      isTimeline: false,
    });

    const zeroSeries = option.series.find((series) => series.id === 'zeroDelta');
    expect(zeroSeries).toMatchObject({
      type: 'custom',
      data: [[0, 30, 0]],
      clip: false,
    });
    expect(typeof zeroSeries.renderItem).toBe('function');
    expect(option.series[1].barMinHeight).toBeUndefined();
  });

  test('launches without statistics keep a valid Y scale and bars', () => {
    const content = Array.from({ length: 60 }, (_, index) => ({
      id: `launch-${index}`,
      name: 'Regression',
      number: String(index + 1),
      startTime: String(1609459200000 + index * 1000),
      values:
        index === 10
          ? { delta: '0' }
          : { delta: '1', statistics$executions$total: String(index + 1) },
    }));
    const option = getOption({ content, formatMessage, size: { width: 668, height: 496 } });

    expect(Number.isFinite(option.yAxis.interval)).toBe(true);
    expect(option.yAxis.max).toBeGreaterThanOrEqual(60);
    expect(option.series[0].data.every(Number.isFinite)).toBe(true);
    expect(option.series[1].data.every(({ value }) => Number.isFinite(value))).toBe(true);
  });

  describe('launch without test cases (no total in the API response)', () => {
    const buildLaunch = (number, values) => ({
      id: `launch-${number}`,
      name: 'Regression',
      number: String(number),
      startTime: String(1609459200000 + number * 1000),
      values,
    });
    const content = [
      buildLaunch(1, { delta: '0', statistics$executions$total: '50' }),
      buildLaunch(2, { delta: '0' }),
      buildLaunch(3, { delta: '0', statistics$executions$total: '40' }),
      buildLaunch(4, { delta: '2', statistics$executions$total: '42' }),
    ];

    test('drops to 0 and grows back instead of showing stray 0 steps', () => {
      const option = getOption({ content, formatMessage });
      const labels = [0, 1, 2, 3].map((dataIndex) =>
        option.series[1].label.formatter({ dataIndex }),
      );

      expect(labels).toEqual(['0', '-50', '40', '2']);
      expect(option.series[0].data).toEqual([50, 0, 0, 40]);
      expect(option.series[1].data.map(({ value }) => value)).toEqual([0, 50, 40, 2]);
    });

    test('tooltip shows 0 total test cases, not NaN', () => {
      const option = getOption({ content, formatMessage });
      const html = option.tooltip.formatter({ seriesId: 'bar', dataIndex: 1, value: 50 });

      expect(html).not.toContain('NaN');
      expect(html).toMatch(/Total test cases: <span[^>]*>0<\/span>/);
    });

    test('timeline mode keeps the API deltas', () => {
      const option = getOption({
        content: {
          '2021-01-01': { values: { delta: '0', statistics$executions$total: '50' } },
          '2021-01-02': { values: { delta: '-50', statistics$executions$total: '0' } },
        },
        formatMessage,
        isTimeline: true,
      });

      expect(option.series[1].label.formatter({ dataIndex: 1 })).toBe('-50');
    });
  });

  describe('delta labels by chart width', () => {
    const content = Array.from({ length: 60 }, (_, index) => ({
      id: `launch-${index}`,
      name: 'Regression',
      number: String(index + 1),
      startTime: String(1609459200000 + index * 1000),
      values: { delta: '12', statistics$executions$total: String(12 * (index + 1)) },
    }));
    const visibleLabels = (formatter) =>
      content.map((_, dataIndex) => formatter({ dataIndex })).filter(Boolean);

    test('labels that do not fit are empty, so nothing can show on hover', () => {
      const option = getOption({ content, formatMessage, size: { width: 668, height: 496 } });
      const labels = visibleLabels(option.series[1].label.formatter);

      expect(labels.length).toBeGreaterThan(0);
      expect(labels.length).toBeLessThan(content.length);
      expect(option.series[1].labelLayout).toBeUndefined();
    });

    test('every bar is labelled when they all fit', () => {
      const option = getOption({ content, formatMessage, size: { width: 3000, height: 496 } });

      expect(visibleLabels(option.series[1].label.formatter)).toHaveLength(content.length);
    });

    test('resize update changes the label density', () => {
      const [{ label: narrow }] = getAxesUpdate(content, { width: 500, height: 496 }).series;
      const [{ label: wide }] = getAxesUpdate(content, { width: 1500, height: 496 }).series;

      expect(visibleLabels(wide.formatter).length).toBeGreaterThan(
        visibleLabels(narrow.formatter).length,
      );
    });
  });

  test('tooltip is built from the hovered launch, whichever series is hovered', () => {
    const option = getOption({ content: sampleLaunchContent, formatMessage });
    const tooltipFor = (seriesId, dataIndex) =>
      option.tooltip.formatter({ seriesId, dataIndex, value: 0 });

    const declineHtml = tooltipFor('bar', 1);
    expect(declineHtml).toContain('Demo Tests #2');
    expect(declineHtml).toContain('-3');
    expect(declineHtml).toContain('17');

    const zeroHtml = tooltipFor('zeroDelta', 2);
    expect(zeroHtml).toContain('Demo Tests #3');
    expect(zeroHtml).toContain('17');
  });

  describe('label density by chart size', () => {
    const buildLaunches = (count) =>
      Array.from({ length: count }, (_, index) => ({
        id: `launch-${index}`,
        name: 'Regression',
        number: String(index + 1),
        startTime: String(1609459200000 + index * 86400000),
        values: { delta: '5', statistics$executions$total: String(5 * (index + 1)) },
      }));
    const buildDays = (count) =>
      Object.fromEntries(
        buildLaunches(count).map(({ values }, index) => [
          `2021-01-${String(index + 1).padStart(2, '0')}`,
          { values },
        ]),
      );
    const countLabelled = (interval, count) =>
      Array.from({ length: count }, (_, index) => index).filter(interval).length;

    test('reference size labels every launch and every second day', () => {
      const size = { width: 668, height: 496 };
      const launch = getOption({ content: buildLaunches(14), formatMessage, size });
      const timeline = getOption({
        content: buildDays(14),
        formatMessage,
        isTimeline: true,
        size,
      });

      expect(countLabelled(launch.xAxis.axisLabel.interval, 14)).toBe(14);
      expect(countLabelled(timeline.xAxis.axisLabel.interval, 14)).toBe(7);
    });

    test('a taller and wider chart gets more labels on resize', () => {
      const content = buildLaunches(40);
      const small = getAxesUpdate(content, { width: 400, height: 250 });
      const large = getAxesUpdate(content, { width: 1200, height: 900 });

      expect(large.yAxis.interval).toBeLessThan(small.yAxis.interval);
      expect(countLabelled(large.xAxis.axisLabel.interval, 40)).toBeGreaterThan(
        countLabelled(small.xAxis.axisLabel.interval, 40),
      );
    });

    test('axes update matches the initial option for the same size', () => {
      const content = buildLaunches(20);
      const size = { width: 668, height: 496 };
      const option = getOption({ content, formatMessage, size });
      const update = getAxesUpdate(content, size);

      expect(update.yAxis).toEqual({ max: option.yAxis.max, interval: option.yAxis.interval });
    });
  });
});
