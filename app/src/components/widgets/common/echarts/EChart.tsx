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

import { useEffect, useMemo, useRef, type ReactElement } from 'react';
import type { EChartsType } from 'echarts/core';
import { CustomChart } from 'echarts/charts';
import { createClassnames } from 'common/utils';
import { Legend } from 'components/widgets/common/legend';
import { useLegendLayout } from 'components/widgets/common/legend/useLegendLayout';
import { echarts } from './echartsSetup';
import { ECHARTS_THEME } from './configHelpers';

echarts.use([CustomChart]);
import { crispSvgSplitLines } from './crispSvgSplitLines';
import type { EChartCustomData, EChartOptionResult, EChartProps, EChartsOption } from './types';
import styles from './EChart.scss';

const cx = createClassnames(styles);

const DEFAULT_LEGEND_CONFIG = {
  showLegend: false,
  onChangeLegend: () => {},
  uncheckedLegendItems: [] as string[],
  legendProps: {} as Record<string, unknown>,
};

// how much `grid.bottom` grows with the zoom slider, see getGridBottom in launchStatisticsChart
const ZOOM_SLIDER_SPACE = 45;

const applyUncheckedLegendItems = (chart: EChartsType, items: string[]) => {
  items.forEach((name) => {
    chart.dispatchAction({ type: 'legendUnSelect', name });
  });
};

const mergeOption = (option: EChartsOption): EChartsOption => {
  const themeGrid = ECHARTS_THEME.grid as object;
  const themeLegend = ECHARTS_THEME.legend as object;

  const grid = Array.isArray(option.grid)
    ? option.grid.map((item): object => ({ ...themeGrid, ...(item as object) }))
    : { ...themeGrid, ...(option.grid as object) };

  const legend = Array.isArray(option.legend)
    ? option.legend.map((item): object => ({
        ...themeLegend,
        ...(item as object),
        show: false,
      }))
    : { ...themeLegend, ...(option.legend as object), show: false };

  return {
    ...ECHARTS_THEME,
    ...option,
    textStyle: {
      ...ECHARTS_THEME.textStyle,
      ...option.textStyle,
    },
    grid,
    tooltip: {
      ...(ECHARTS_THEME.tooltip as object),
      ...(option.tooltip as object),
    },
    legend,
  };
};

// A rebuilt option resets the zoom, so the range selected by the user is carried over.
const keepZoomRange = (chart: EChartsType, option: EChartsOption): EChartsOption => {
  const current = chart.getOption()?.dataZoom as
    | Array<{ start?: number; end?: number }>
    | undefined;

  if (!Array.isArray(option.dataZoom) || !current?.length) {
    return option;
  }

  return {
    ...option,
    dataZoom: option.dataZoom.map((zoom, index): object => ({
      ...(zoom as object),
      start: current[index]?.start,
      end: current[index]?.end,
    })),
  };
};

export const EChart = ({
  widget = {},
  container,
  isPreview = false,
  heightOffset = 0,
  configData,
  option: optionProp,
  legendConfig = DEFAULT_LEGEND_CONFIG,
  chartCreatedCallback = () => {},
  onChartReady = () => {},
  className = '',
  resizedCallback,
}: EChartProps): ReactElement | null => {
  const chartNodeRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<EChartsType | null>(null);
  const customDataRef = useRef<EChartCustomData>({});
  const chartCreatedCallbackRef = useRef(chartCreatedCallback);
  const onChartReadyRef = useRef(onChartReady);
  const resizedCallbackRef = useRef(resizedCallback);

  const {
    showLegend = false,
    onChangeLegend = DEFAULT_LEGEND_CONFIG.onChangeLegend,
    uncheckedLegendItems = [],
    legendProps = {},
    isZoomEnabled = false,
    minHeight: legendMinHeight = 0,
    onHeightChange: onLegendHeightChange,
  } = legendConfig;
  const isLegendShown = !isPreview && showLegend;
  const {
    maxHeight: legendMaxHeight,
    rowGap: legendRowGap,
    legendHeight: ownLegendHeight,
    contentRef: legendContentRef,
  } = useLegendLayout({
    container,
    reservedHeight: heightOffset + (isZoomEnabled ? ZOOM_SLIDER_SPACE : 0),
  });
  const legendHeight = isLegendShown
    ? Math.max(ownLegendHeight, Math.min(legendMinHeight, legendMaxHeight))
    : 0;
  const appliedLegendHeightRef = useRef(legendHeight);
  const uncheckedLegendItemsRef = useRef(uncheckedLegendItems);
  const isLegendInteractive =
    isLegendShown && !(legendProps as { disabled?: boolean }).disabled;

  useEffect(() => {
    chartCreatedCallbackRef.current = chartCreatedCallback;
    onChartReadyRef.current = onChartReady;
    resizedCallbackRef.current = resizedCallback;
    uncheckedLegendItemsRef.current = uncheckedLegendItems;
  }, [chartCreatedCallback, onChartReady, resizedCallback, uncheckedLegendItems]);

  useEffect(() => {
    if (isLegendShown) {
      onLegendHeightChange?.(ownLegendHeight);
    }
  }, [isLegendShown, ownLegendHeight, onLegendHeightChange]);

  const built = useMemo(() => {
    if (optionProp) {
      return {
        option: mergeOption(optionProp),
        customData: {},
        legendItems: [] as string[],
        colors: {},
      };
    }

    if (!configData?.getOption || !container) {
      return null;
    }

    const { getOption, ...configParams } = configData;
    const height = Math.max(container.clientHeight - heightOffset, 0);
    const result: EChartOptionResult = getOption({
      content: widget.content?.result,
      isPreview,
      size: { height, width: container.clientWidth },
      legendHeight,
      ...configParams,
    });
    const { customData = {}, ...option } = result;

    return {
      option: mergeOption(option),
      customData,
      legendItems: customData.legendItems || [],
      colors: customData.colors || {},
    };
  }, [optionProp, configData, container, heightOffset, isPreview, widget, legendHeight]);

  useEffect(() => {
    const node = chartNodeRef.current;
    if (!node || !built?.option) {
      return undefined;
    }

    customDataRef.current = built.customData;

    let chart = chartRef.current;
    if (!chart) {
      const height = container
        ? Math.max(container.clientHeight - heightOffset, 0)
        : undefined;
      chart = echarts.init(node, undefined, {
        height,
        renderer: 'svg',
      });
      chartRef.current = chart;
      chartCreatedCallbackRef.current(node, chart, customDataRef.current);
      onChartReadyRef.current(chart);
    }

    const isLegendHeightChanged = appliedLegendHeightRef.current !== legendHeight;
    appliedLegendHeightRef.current = legendHeight;
    chart.setOption(isLegendHeightChanged ? keepZoomRange(chart, built.option) : built.option, {
      notMerge: true,
    });

    // a rebuilt option restores all series, so the hidden ones are re-applied here
    if (isLegendInteractive) {
      applyUncheckedLegendItems(chart, uncheckedLegendItemsRef.current);
    }

    requestAnimationFrame(() => {
      crispSvgSplitLines(chart);
    });

    return undefined;
  }, [built, container, heightOffset, isPreview, isLegendInteractive, legendHeight]);

  // Legend changes don't rebuild the option (that would reset the zoom range), only the selection.
  useEffect(() => {
    const chart = chartRef.current;
    if (chart && isLegendInteractive) {
      applyUncheckedLegendItems(chart, uncheckedLegendItems);
    }
  }, [uncheckedLegendItems, isLegendInteractive]);

  // Opt-in (customData.resizeCursor): charts with drag-to-scroll show the horizontal-resize
  // cursor as the default over the plot area; hovering a series element keeps the pointer.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || isPreview || !built?.customData?.resizeCursor) {
      return undefined;
    }

    const zr = chart.getZr();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const handleMouseMove = (event: { target?: unknown; offsetX: number; offsetY: number }) => {
      let insideGrid = false;
      try {
        insideGrid = chart.containPixel({ gridIndex: 0 }, [event.offsetX, event.offsetY]);
      } catch {
        insideGrid = false;
      }
      // Deferred so it runs after zrender applies its own cursor for this event.
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (chart.isDisposed()) {
          return;
        }
        if (!event.target && insideGrid) {
          zr.setCursorStyle('ew-resize');
        } else if (event.target && insideGrid) {
          zr.setCursorStyle('pointer');
        }
      }, 0);
    };

    zr.on('mousemove', handleMouseMove);
    return () => {
      clearTimeout(timer);
      if (!chart.isDisposed()) {
        zr.off('mousemove', handleMouseMove);
      }
    };
  }, [built, isPreview]);

  // Opt-in (customData.pointerCursorInGrid): a click anywhere in the plot area navigates,
  // so the pointer cursor is shown over the whole area, not only over the series line.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart || isPreview || !built?.customData?.pointerCursorInGrid) {
      return undefined;
    }

    const zr = chart.getZr();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const handleMouseMove = (event: { offsetX: number; offsetY: number }) => {
      let insideGrid = false;
      try {
        insideGrid = chart.containPixel({ gridIndex: 0 }, [event.offsetX, event.offsetY]);
      } catch {
        insideGrid = false;
      }
      // Deferred so it runs after zrender applies its own cursor for this event.
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!chart.isDisposed() && insideGrid) {
          zr.setCursorStyle('pointer');
        }
      }, 0);
    };

    zr.on('mousemove', handleMouseMove);
    return () => {
      clearTimeout(timer);
      if (!chart.isDisposed()) {
        zr.off('mousemove', handleMouseMove);
      }
    };
  }, [built, isPreview]);

  useEffect(() => {
    const resizeTarget = container || chartNodeRef.current;
    if (!resizeTarget || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const resizeObserver = new ResizeObserver(() => {
      const chart = chartRef.current;
      if (!chart || typeof chart.resize !== 'function') {
        return;
      }

      try {
        const height = container
          ? Math.max(container.clientHeight - heightOffset, 0)
          : undefined;
        chart.resize(height !== undefined ? { height } : undefined);
        requestAnimationFrame(() => {
          if (chartRef.current === chart) {
            crispSvgSplitLines(chart);
          }
        });
        resizedCallbackRef.current?.();
      } catch {
        // Chart may already be disposed while ResizeObserver is flushing
      }
    });

    resizeObserver.observe(resizeTarget);

    return () => {
      resizeObserver.disconnect();
    };
  }, [container, heightOffset]);

  useEffect(() => {
    const chart = chartRef.current;
    const node = chartNodeRef.current;
    const onChartClick = configData?.onChartClick as
      | ((params: Record<string, unknown>) => void)
      | undefined;

    if (!chart || !node || !onChartClick || isPreview) {
      return undefined;
    }

    const resolveAxisIndex = (offsetX: number): number | null => {
      try {
        const axisIndex = chart.convertFromPixel({ xAxisIndex: 0 }, offsetX);
        return Number.isInteger(axisIndex) ? axisIndex : null;
      } catch {
        return null;
      }
    };

    const seriesList =
      (built?.option?.series as Array<{ id?: string; name?: string; data?: unknown[] }> | undefined) ??
      [];

    const hoveredSeriesRef = (customDataRef.current as Record<string, unknown>)
      .hoveredSeriesRef as { current: string | null } | undefined;
    const isAreaMode = !!(customDataRef.current as Record<string, unknown>).isAreaMode;

    const handleChartClick = (params: {
      dataIndex?: number;
      seriesId?: string;
      seriesName?: string;
      name?: string;
      value?: unknown;
      event?: { offsetX?: number };
    }) => {
      let index = params.dataIndex ?? 0;
      const offsetX = params.event?.offsetX;
      if (offsetX !== undefined) {
        const axisIndex = resolveAxisIndex(offsetX);
        if (axisIndex !== null) {
          index = axisIndex;
        }
      }
      onChartClick({
        index,
        id: params.seriesId || params.seriesName || params.name,
        value: params.value,
        name: params.name,
      });
    };

    if (isAreaMode) {
      // Track the hovered area (used by the tooltip) and lighten only that area. Every series is sent
      // with its id AND color, otherwise ECharts resets the colors to the same value.
      const colors = ((customDataRef.current as Record<string, unknown>).colors ?? {}) as Record<
        string,
        string
      >;
      // without colors the update would reset the areas to one color, so leave them untouched
      const paintAreas = (hoveredId: string | null) =>
        Object.keys(colors).length > 0 &&
        chart.setOption({
          series: seriesList.map((s) => {
            const id = s.id || s.name;
            return {
              id,
              areaStyle: { color: colors[id], opacity: hoveredId === id ? 0.75 : 1 },
            };
          }),
        });

      const handleAreaMouseOver = (params: { seriesId?: string; seriesName?: string }) => {
        const id = params.seriesId || params.seriesName || null;
        if (!hoveredSeriesRef || hoveredSeriesRef.current === id) return;
        hoveredSeriesRef.current = id;
        paintAreas(id);
      };

      const handleAreaMouseOut = () => {
        if (!hoveredSeriesRef?.current) return;
        hoveredSeriesRef.current = null;
        paintAreas(null);
      };

      chart.on('mouseover', handleAreaMouseOver);
      chart.on('mouseout', handleAreaMouseOut);
      chart.on('click', handleChartClick);
      return () => {
        chart.off('mouseover', handleAreaMouseOver);
        chart.off('mouseout', handleAreaMouseOut);
        chart.off('click', handleChartClick);
      };
    }

    if (seriesList.length === 1) {
      const [series] = seriesList;
      const seriesId = series.id ?? series.name;
      const dataLen = series.data?.length ?? 0;
      const yAxisOption = built?.option?.yAxis;
      const isHorizontalBar =
        ((Array.isArray(yAxisOption) ? yAxisOption[0] : yAxisOption) as { type?: string } | undefined)
          ?.type === 'category';

      const handleDomClick = (event: MouseEvent) => {
        const rect = node.getBoundingClientRect();
        const offsetX = event.clientX - rect.left;
        const offsetY = event.clientY - rect.top;

        let insideGrid = true;
        try {
          insideGrid = chart.containPixel({ gridIndex: 0 }, [offsetX, offsetY]);
        } catch {
          insideGrid = true;
        }
        if (!insideGrid) {
          return;
        }

        let index: number | null = null;
        try {
          const pixelValue = isHorizontalBar ? offsetY : offsetX;
          const axisConfig = isHorizontalBar ? { yAxisIndex: 0 } : { xAxisIndex: 0 };
          const axisValue = chart.convertFromPixel(axisConfig, pixelValue);
          if (Number.isFinite(axisValue)) {
            const rounded = Math.round(axisValue);
            if (rounded >= 0 && rounded < dataLen) {
              index = rounded;
            }
          }
        } catch {
          // ignore
        }

        if (index === null) {
          return;
        }

        onChartClick({
          index,
          id: seriesId,
          value: series.data?.[index],
          name: undefined,
        });
      };

      node.addEventListener('click', handleDomClick);

      return () => {
        node.removeEventListener('click', handleDomClick);
      };
    }

    chart.on('click', handleChartClick);

    return () => {
      chart.off('click', handleChartClick);
    };
  }, [built, configData?.onChartClick, isPreview]);

  useEffect(
    () => () => {
      if (chartRef.current) {
        chartRef.current.dispose();
        chartRef.current = null;
      }
    },
    [],
  );

  const onLegendMouseOut = () => {
    chartRef.current?.dispatchAction({ type: 'downplay' });
  };

  const onLegendMouseOver = (id: string) => {
    chartRef.current?.dispatchAction({ type: 'highlight', seriesName: id });
  };

  const onClickLegendItem = (id: string) => {
    onChangeLegend(id, () => {});
    chartRef.current?.dispatchAction({ type: 'legendToggleSelect', name: id });
  };

  if (!built) {
    return null;
  }

  return (
    <>
      <div ref={chartNodeRef} className={cx('e-chart', className)} />
      {isLegendShown && (
        <Legend
          items={built.legendItems}
          colors={built.colors}
          {...legendProps}
          minHeight={legendHeight}
          maxHeight={legendMaxHeight}
          rowGap={legendRowGap}
          contentRef={legendContentRef}
          uncheckedLegendItems={uncheckedLegendItems}
          onClick={onClickLegendItem}
          onMouseOver={onLegendMouseOver}
          onMouseOut={onLegendMouseOut}
        />
      )}
    </>
  );
};
