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

import { getLegendMaxHeight, getLegendRowGap, getLegendRowsHeight } from './legendLayout';

// widgetsGrid.jsx: 63px grid row, 8px gap; the widget header and paddings take 76px
const getContentHeight = (gridRows: number) => gridRows * 63 + (gridRows - 1) * 8 - 76;

describe('getLegendMaxHeight', () => {
  test('gives the legend all the height except the part kept for the chart', () => {
    expect(getLegendMaxHeight({ contentHeight: getContentHeight(5) })).toBe(getLegendRowsHeight(4, 8));
    expect(getLegendMaxHeight({ contentHeight: getContentHeight(6) })).toBe(getLegendRowsHeight(6, 8));
    expect(getLegendMaxHeight({ contentHeight: getContentHeight(7) })).toBe(getLegendRowsHeight(10, 4));
  });

  test('adds a row only when the whole row fits', () => {
    expect(getLegendMaxHeight({ contentHeight: 160 + 75 })).toBe(getLegendRowsHeight(2, 8));
    expect(getLegendMaxHeight({ contentHeight: 160 + 76 })).toBe(getLegendRowsHeight(3, 8));
  });

  test('excludes the reserved height', () => {
    const contentHeight = getContentHeight(5);

    expect(getLegendMaxHeight({ contentHeight, reservedHeight: 45 })).toBe(getLegendRowsHeight(2, 8));
  });

  test('keeps at least one row', () => {
    expect(getLegendMaxHeight({ contentHeight: 0 })).toBe(20);
    expect(getLegendMaxHeight({ contentHeight: 100, reservedHeight: 45 })).toBe(20);
    expect(getLegendMaxHeight({ contentHeight: 160 })).toBe(20);
  });

  test('shows one row in a saved 4x4 widget, with and without the zoom slider', () => {
    const contentHeight = getContentHeight(4);

    expect(getLegendMaxHeight({ contentHeight })).toBe(20);
    expect(getLegendMaxHeight({ contentHeight, reservedHeight: 45 })).toBe(20);
  });

  test('row gap is 8px in widgets of 4-6 grid rows and 4px starting from 7', () => {
    const gaps = [4, 5, 6, 7, 8, 12].map((rows) => getLegendRowGap(getContentHeight(rows)));

    expect(gaps).toEqual([8, 8, 8, 4, 4, 4]);
    expect([399, 400].map(getLegendRowGap)).toEqual([8, 4]);
  });
});
