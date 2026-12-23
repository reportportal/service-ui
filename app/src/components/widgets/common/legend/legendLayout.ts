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

// keep in sync with the `.legend-item` height in legend.scss
export const LEGEND_ROW_HEIGHT = 20;
export const LEGEND_ROW_GAP = 8;
export const LEGEND_ROW_GAP_COMPACT = 4;
// 33px plot offset with a one-row legend, as in the comparison and investigated charts before
export const LEGEND_CHART_GAP = 13;

// between the content heights of 6 (342px) and 7 (413px) grid rows
const COMPACT_GAP_MIN_CONTENT_HEIGHT = 400;
const MIN_ROWS = 1;
// includes the axis labels and the gap under the legend
const MIN_CHART_HEIGHT = 160;

export interface LegendMaxHeightParams {
  contentHeight: number;
  reservedHeight?: number;
}

export const getLegendRowsHeight = (rows: number, rowGap = LEGEND_ROW_GAP): number =>
  rows * LEGEND_ROW_HEIGHT + (rows - 1) * rowGap;

export const getLegendRowGap = (contentHeight: number): number =>
  contentHeight >= COMPACT_GAP_MIN_CONTENT_HEIGHT ? LEGEND_ROW_GAP_COMPACT : LEGEND_ROW_GAP;

export const getLegendMaxHeight = ({
  contentHeight,
  reservedHeight = 0,
}: LegendMaxHeightParams): number => {
  const rowGap = getLegendRowGap(contentHeight);
  const availableHeight = contentHeight - reservedHeight - MIN_CHART_HEIGHT;
  const fittingRows = Math.floor((availableHeight + rowGap) / (LEGEND_ROW_HEIGHT + rowGap));

  return getLegendRowsHeight(Math.max(fittingRows, MIN_ROWS), rowGap);
};
