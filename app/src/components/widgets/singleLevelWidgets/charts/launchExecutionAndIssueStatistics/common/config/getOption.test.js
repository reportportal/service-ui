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

import { getOption } from './getOption';
import { sampleContent, sampleContentFields, sampleGetColumns } from './fixtures/sampleContent';

const formatMessage = (msg) => msg?.defaultMessage ?? msg?.id ?? msg;

// Avoids rendering the real `IssueTypeStatTooltip` component through
// ReactDOMServer — its own unrelated defaultProps deprecation warning would
// otherwise fail this suite (jestsetup.js turns console.error into a throw).
// This keeps the assertion on what this migration actually changed: how the
// tooltip resolves the hovered slice's id and percentage.
jest.mock('components/widgets/common/tooltip', () => ({
  createTooltipRenderer:
    (_TooltipComponent, paramsCalculator, customProps) => (data, _title, _value, color) => {
      const props = paramsCalculator(data, color, customProps);
      const launch = props.itemName ? `${props.itemName}|` : '';
      return `<div>${launch}${props.issueStatNameProps.itemName}:${props.itemCases}</div>`;
    },
}));

describe('donutChart getOption', () => {
  test('builds one pie slice per column, colored and sized by value', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
    });

    expect(option.series).toHaveLength(1);
    expect(option.series[0]).toMatchObject({
      type: 'pie',
      radius: ['64%', '80%'],
      // Shifted down from dead-center so the ring doesn't sit flush against
      // the legend/title above it.
      center: ['50%', '60%'],
    });
    expect(option.series[0].data).toEqual([
      {
        id: 'statistics$executions$passed',
        name: 'statistics$executions$passed',
        value: 60,
        itemStyle: { color: '#56b985' },
      },
      {
        id: 'statistics$executions$failed',
        name: 'statistics$executions$failed',
        value: 30,
        itemStyle: { color: '#f65e5e' },
      },
      {
        id: 'statistics$executions$skipped',
        name: 'statistics$executions$skipped',
        value: 10,
        itemStyle: { color: '#6d6d6d' },
      },
    ]);
    // No series-level id/name — the generic click/tooltip param resolution
    // must fall through to each data point's own name, not the series id.
    expect(option.series[0].id).toBeUndefined();
    expect(option.series[0].name).toBeUndefined();
    expect(option.series).toHaveLength(1);
    expect(option.series[0].emphasis.scale).toBe(false);
    expect(option.series[0].label.show).toBe(false);
    expect(option.series[0].labelLine.show).toBe(false);
    expect(option.customData.legendItems).toEqual([
      'statistics$executions$passed',
      'statistics$executions$failed',
      'statistics$executions$skipped',
    ]);
  });

  test('renders the total and subtitle as a graphic overlay instead of a manual DOM patch', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'Sum',
    });

    expect(option.graphic).toHaveLength(2);
    expect(option.graphic[0].textContent.style).toMatchObject({
      text: '100',
      fontSize: 24,
      fontWeight: 400,
      fill: '#3f3f3f',
      fontFamily: 'Roboto',
    });
    expect(option.graphic[1].textContent.style).toMatchObject({
      text: 'Sum',
      fontSize: 13,
      fontWeight: 400,
      fill: '#656d7a',
      fontFamily: 'Roboto',
    });
    // Both lines are anchored on the ring's true center (60%); their px offsets split the pair.
    expect(option.graphic[0].top).toBe('60%');
    expect(option.graphic[1].top).toBe('60%');
    expect(option.graphic[0].textConfig.offset).toEqual([0, -11]);
    expect(option.graphic[1].textConfig.offset).toEqual([0, 16]);
  });

  test('places the ring and its label into the area below the legend', () => {
    const build = (small) =>
      getOption({
        content: sampleContent,
        contentFields: sampleContentFields,
        isPreview: false,
        formatMessage,
        configParams: { getColumns: sampleGetColumns },
        chartText: 'SUM',
        small,
        legendHeight: 77,
      });

    [false, true].forEach((small) => {
      const { series, graphic } = build(small);

      expect(series[0]).toMatchObject({ top: 90, center: ['50%', '50%'], radius: ['64%', '80%'] });
      expect(graphic[0].top).toBe('50%');
    });
    // half of the 90px legend space, minus the usual 11px shift of the value line
    expect(build(false).graphic[0].textConfig.offset).toEqual([0, 34]);
  });

  test('excludes unchecked legend items from the center total, like the old chart.data.shown() total', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      uncheckedLegendItems: ['statistics$executions$skipped'],
    });

    // Full total is 100 (60 + 30 + 10); with "skipped" unchecked it's 90.
    expect(option.graphic[0].textContent.style.text).toBe('90');
  });

  test('omits the pie series and shows a 0 total when every legend item is unchecked', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      uncheckedLegendItems: [
        'statistics$executions$passed',
        'statistics$executions$failed',
        'statistics$executions$skipped',
      ],
    });

    expect(option.series).toEqual([]);
    expect(option.graphic[0].textContent.style.text).toBe('0');
    // All three stay selectable in the legend even though none are plotted.
    expect(option.customData.legendItems).toEqual([
      'statistics$executions$passed',
      'statistics$executions$failed',
      'statistics$executions$skipped',
    ]);
  });

  test('drops unchecked items from the pie data instead of leaving them at 0%', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      uncheckedLegendItems: ['statistics$executions$skipped'],
    });

    expect(option.series[0].data.map((item) => item.id)).toEqual([
      'statistics$executions$passed',
      'statistics$executions$failed',
    ]);
  });

  test('drops 0-value items from the pie data so they get no wedge or label, but keeps them in the legend', () => {
    const zeroItemGetColumns = () => ({
      columns: [
        ['statistics$executions$passed', 60],
        ['statistics$executions$failed', 30],
        ['statistics$executions$skipped', 0],
      ],
      colors: {
        statistics$executions$passed: '#56b985',
        statistics$executions$failed: '#f65e5e',
        statistics$executions$skipped: '#6d6d6d',
      },
    });

    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: zeroItemGetColumns },
      chartText: 'SUM',
    });

    expect(option.series[0].data.map((item) => item.id)).toEqual([
      'statistics$executions$passed',
      'statistics$executions$failed',
    ]);
    expect(option.customData.legendItems).toEqual([
      'statistics$executions$passed',
      'statistics$executions$failed',
      'statistics$executions$skipped',
    ]);
  });

  test('shrinks the center label and hides per-slice labels in small-view mode', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      small: true,
    });

    expect(option.graphic[0].textContent.style.fontSize).toBe(15);
    expect(option.series[0].label.show).toBe(false);
    expect(option.series[0].labelLine.show).toBe(false);
    // No separate label series in small-view mode (only the ring itself),
    // so there's nothing for the hover-grow effect to detach from.
    expect(option.series).toHaveLength(1);
    expect(option.series[0].emphasis.scale).toBe(false);
  });

  test('shrinks and lowers the ring itself in small-view mode, not just its labels', () => {
    const normalOption = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      small: false,
    });
    const smallOption = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      small: true,
    });

    expect(smallOption.series[0].radius).toEqual(['40%', '50%']);
    expect(smallOption.series[0].center).toEqual(['50%', '70%']);
    expect(smallOption.series[0].radius).not.toEqual(normalOption.series[0].radius);
    expect(smallOption.series[0].center).not.toEqual(normalOption.series[0].center);
  });

  test('hides per-slice labels and tooltip and makes the pie non-interactive in preview mode, without a center total', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: true,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
    });

    expect(option.series[0].silent).toBe(true);
    expect(option.series[0].label.show).toBe(false);
    expect(option.tooltip.show).toBe(false);
    expect(option.graphic).toEqual([]);
  });

  test('centers the ring in preview mode even when small, since no legend renders there to clear', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: true,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      small: true,
    });

    expect(option.series[0].center).toEqual(['50%', '50%']);
  });

  test('uses a bigger ring in preview than the general small-view size, since preview never needs legend clearance', () => {
    const smallOption = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      small: true,
    });
    const previewOption = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: true,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'SUM',
      small: true,
    });

    expect(previewOption.series[0].radius).toEqual(['65.6%', '82%']);
    expect(previewOption.series[0].radius).not.toEqual(smallOption.series[0].radius);
  });

  test('omits the pie series entirely (not even an empty ring) when every column is zero', () => {
    const zeroGetColumns = () => ({
      columns: [
        ['statistics$defects$product_bug$total', 0],
        ['statistics$defects$automation_bug$total', 0],
      ],
      colors: {
        statistics$defects$product_bug$total: '#f65e5e',
        statistics$defects$automation_bug$total: '#f4a239',
      },
    });

    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: zeroGetColumns },
      chartText: 'ISSUES',
    });

    expect(option.series).toEqual([]);
    expect(option.graphic[0].textContent.style.text).toBe('0');
    expect(option.graphic[1].textContent.style.text).toBe('ISSUES');
  });

  test('tooltip formatter reports the hovered slice as series: value', () => {
    const option = getOption({
      content: sampleContent,
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'Sum',
    });

    const html = option.tooltip.formatter({
      dataIndex: 0,
      name: 'statistics$executions$passed',
      value: 60,
      color: '#56b985',
    });

    // The id comes from the slice's own `name`, not the (unset) series id.
    expect(html).toBe('<div>statistics$executions$passed:60 (60.00%)</div>');
  });

  test('tooltip formatter includes launch name when content has name/number', () => {
    const option = getOption({
      content: { name: 'Nightly', number: 160, values: sampleContent[0].values },
      contentFields: sampleContentFields,
      isPreview: false,
      formatMessage,
      configParams: { getColumns: sampleGetColumns },
      chartText: 'Sum',
    });

    const html = option.tooltip.formatter({
      dataIndex: 0,
      name: 'statistics$executions$passed',
      value: 60,
      color: '#56b985',
    });

    expect(html).toBe('<div>Nightly #160|statistics$executions$passed:60 (60.00%)</div>');
  });
});
