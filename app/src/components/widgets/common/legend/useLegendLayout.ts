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

import { useCallback, useEffect, useRef, useState } from 'react';
import { getLegendMaxHeight, getLegendRowGap, LEGEND_ROW_HEIGHT } from './legendLayout';

interface UseLegendLayoutParams {
  container?: Element;
  reservedHeight?: number;
}

interface LegendLayout {
  /** Height limit of the visible legend part, always a whole number of rows. */
  maxHeight: number;
  rowGap: number;
  /** Height the legend takes: all its rows, or `maxHeight` when they don't fit. */
  legendHeight: number;
  contentRef: (node: HTMLElement | null) => void;
}

export const useLegendLayout = ({
  container,
  reservedHeight = 0,
}: UseLegendLayoutParams): LegendLayout => {
  const getContentHeight = useCallback(() => container?.clientHeight ?? 0, [container]);

  const [maxHeight, setMaxHeight] = useState(() =>
    getLegendMaxHeight({ contentHeight: getContentHeight(), reservedHeight }),
  );
  const [rowGap, setRowGap] = useState(() => getLegendRowGap(getContentHeight()));
  const [rowsHeight, setRowsHeight] = useState(LEGEND_ROW_HEIGHT);
  const rowsObserverRef = useRef<ResizeObserver | null>(null);

  useEffect(() => {
    const updateLimits = () => {
      const contentHeight = getContentHeight();
      setMaxHeight(getLegendMaxHeight({ contentHeight, reservedHeight }));
      setRowGap(getLegendRowGap(contentHeight));
    };

    updateLimits();
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const resizeObserver = new ResizeObserver(updateLimits);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, [container, getContentHeight, reservedHeight]);

  // a callback ref, because the legend can be mounted later than the chart
  const contentRef = useCallback((node: HTMLElement | null) => {
    rowsObserverRef.current?.disconnect();
    rowsObserverRef.current = null;
    if (!node) {
      return;
    }

    const updateRowsHeight = () =>
      setRowsHeight(Math.max(node.offsetHeight, LEGEND_ROW_HEIGHT));

    updateRowsHeight();
    if (typeof ResizeObserver !== 'undefined') {
      rowsObserverRef.current = new ResizeObserver(updateRowsHeight);
      rowsObserverRef.current.observe(node);
    }
  }, []);

  return { maxHeight, rowGap, legendHeight: Math.min(rowsHeight, maxHeight), contentRef };
};
