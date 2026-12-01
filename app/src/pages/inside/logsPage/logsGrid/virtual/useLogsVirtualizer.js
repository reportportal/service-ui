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

import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import {
  LOGS_OVERSCAN,
  estimateRowSize,
  getScrollMargin,
  getScrollAnchor,
  getPinnedScrollAnchor,
  getAnchoredScrollOffset,
} from './utils';

// frames to wait for the scroll element of the layout before the rows are rendered without it
const SCROLL_ELEMENT_WAIT_FRAMES = 30;

// Virtualises the rows of the logs grid inside of the scroll element of the page layout.
// layoutKey changes when the size of all rows changes (size preset, console view, markdown...).
// "virtual" is false when there is no scroll element to virtualise in: all rows are rendered then.
// "scrollReady" is false until the virtualiser can scroll to a row (scrolling before is lost).
export const useLogsVirtualizer = ({ rows, layoutKey, logsSize, scrollContainer }) => {
  const bodyStartRef = useRef(null);
  // null until the offset of the rows in the scroll element is measured
  const [scrollMargin, setScrollMargin] = useState(null);
  // the layout fills its scroll element ref after its children are mounted
  const [scrollElementCheck, setScrollElementCheck] = useState(0);
  const enabled = !!scrollContainer && scrollElementCheck < SCROLL_ELEMENT_WAIT_FRAMES;

  const getScrollElement = useCallback(() => scrollContainer?.current ?? null, [scrollContainer]);
  const getItemKey = useCallback((index) => rows[index].key, [rows]);
  const estimateSize = useCallback(
    (index) => estimateRowSize(rows[index], logsSize),
    [rows, logsSize],
  );

  // eslint-disable-next-line react-hooks/incompatible-library -- nothing here is memoised on the returned functions
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement,
    estimateSize,
    getItemKey,
    overscan: LOGS_OVERSCAN,
    scrollMargin: scrollMargin ?? 0,
    enabled,
  });

  // The row at the top of the view stays in place when rows are added or removed above it ("load
  // previous" pages, steps opened above the view) or the rows move down (the previous page loader
  // above the rows), as the browser anchoring does for a full list (it is off for the virtualised
  // grid). The new offset is applied before the rows to render are computed, so the rows of the
  // new position are rendered in the same frame.
  const scrollAnchorRef = useRef(null);
  // a row kept in place instead of the row at the top of the view while it is in or below the view
  const [pinnedRowKey, keepRowInPlace] = useState(null);
  // the anchor row and the offset into it to show once the new rows are mounted and measured
  const pendingScrollRef = useRef(null);
  const anchor = scrollAnchorRef.current;
  if (
    enabled &&
    anchor &&
    (anchor.rows !== rows || anchor.scrollMargin !== virtualizer.options.scrollMargin)
  ) {
    const index = rows.findIndex(({ key }) => key === anchor.key);
    // the measurements of the new rows are computed with the total size
    virtualizer.getTotalSize();
    const start = index < 0 ? undefined : virtualizer.measurementsCache[index]?.start;
    // the view can have scrolled since the anchor was recorded without a render of the rows
    const liveAnchor =
      virtualizer.scrollOffset === null
        ? anchor
        : { ...anchor, offsetInRow: virtualizer.scrollOffset - anchor.start };
    const offset = getAnchoredScrollOffset(liveAnchor, start, virtualizer.options.scrollMargin);
    if (
      offset !== null &&
      virtualizer.scrollOffset !== null &&
      offset !== virtualizer.scrollOffset
    ) {
      virtualizer.scrollOffset = offset;
      pendingScrollRef.current = { key: anchor.key, offsetInRow: liveAnchor.offsetInRow };
    }
    scrollAnchorRef.current = {
      ...anchor,
      start: start ?? anchor.start,
      offsetInRow:
        offset === null && start !== undefined && virtualizer.scrollOffset !== null
          ? virtualizer.scrollOffset - start
          : liveAnchor.offsetInRow,
      rows,
      scrollMargin: virtualizer.options.scrollMargin,
    };
  }

  // runs before the anchor of the view is recorded again: the anchor is still the row at the top
  // of the view with the sizes before the change
  const layoutKeyRef = useRef(layoutKey);
  useLayoutEffect(() => {
    if (layoutKeyRef.current === layoutKey) {
      return;
    }
    layoutKeyRef.current = layoutKey;
    // the sizes of the rows that are not rendered are not valid anymore; the rendered ones are
    // measured again as a row that kept its height is not reported by the resize observer
    virtualizer.measure();
    virtualizer.elementsCache.forEach((element) => virtualizer.measureElement(element));

    // the rows above the view got new sizes: the row that was at the top of the view is shown there
    const anchor = scrollAnchorRef.current;
    const scrollElement = enabled ? getScrollElement() : null;
    if (!anchor || anchor.aboveRows || !scrollElement) {
      return;
    }
    const index = rows.findIndex(({ key }) => key === anchor.key);
    virtualizer.getTotalSize();
    const item = index < 0 ? undefined : virtualizer.measurementsCache[index];
    if (item) {
      const offset = Math.max(item.start + Math.min(anchor.offsetInRow, item.size), 0);
      virtualizer.scrollOffset = offset;
      scrollElement.scrollTop = offset;
    }
  }, [layoutKey, virtualizer, enabled, getScrollElement, rows]);

  useLayoutEffect(() => {
    const scrollElement = enabled ? getScrollElement() : null;
    if (!scrollElement) {
      scrollAnchorRef.current = null;
      pendingScrollRef.current = null;
      return;
    }
    const pending = pendingScrollRef.current;
    if (pending !== null) {
      // the new rows were laid out with estimated sizes and measured when they were mounted: the
      // anchor row is placed from its start with the measured sizes
      const index = rows.findIndex(({ key }) => key === pending.key);
      virtualizer.getTotalSize();
      const item = index < 0 ? undefined : virtualizer.measurementsCache[index];
      if (item) {
        virtualizer.scrollOffset = Math.max(item.start + pending.offsetInRow, 0);
      }
      scrollElement.scrollTop = virtualizer.scrollOffset;
      pendingScrollRef.current = null;
    }
    if (scrollMargin === null) {
      scrollAnchorRef.current = null;
      return;
    }
    const virtualItems = virtualizer.getVirtualItems();
    const pinnedIndex =
      pinnedRowKey === null ? -1 : rows.findIndex(({ key }) => key === pinnedRowKey);
    scrollAnchorRef.current =
      getPinnedScrollAnchor(
        virtualizer.measurementsCache[pinnedIndex],
        virtualizer.scrollOffset,
        scrollMargin,
        rows,
      ) ?? getScrollAnchor(virtualItems, virtualizer.scrollOffset, scrollMargin, rows);
  });

  useLayoutEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const scrollElement = getScrollElement();
    const bodyStart = bodyStartRef.current;
    if (!scrollElement || !bodyStart) {
      const frame = requestAnimationFrame(() => setScrollElementCheck((check) => check + 1));
      return () => cancelAnimationFrame(frame);
    }

    // the grid starts below the toolbar and the item info: re-measured when the content resizes
    const updateScrollMargin = () => setScrollMargin(getScrollMargin(scrollElement, bodyStart));
    updateScrollMargin();
    const observer = new ResizeObserver(updateScrollMargin);
    Array.from(scrollElement.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [enabled, getScrollElement, scrollElementCheck]);

  // the scroll element is bound to the virtualiser and the offset of the rows in it is measured:
  // the virtualiser can scroll to a row
  const scrollReady = enabled && scrollMargin !== null;

  return { virtualizer, bodyStartRef, virtual: enabled, scrollReady, keepRowInPlace };
};
