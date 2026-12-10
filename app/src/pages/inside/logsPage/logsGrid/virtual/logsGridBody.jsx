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

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import track from 'react-tracking';
import classNames from 'classnames/bind';
import { useScrollContainer } from 'components/main/scrollWrapper';
import { DEFAULT_LOGS_SIZE } from 'common/constants/logsSettings';
import { PREVIOUS } from 'controllers/log';
import {
  nestedStepsSelector,
  requestNestedStepAction,
  loadMoreNestedStepAction,
  fetchCurrentStepAction,
} from 'controllers/log/nestedSteps';
import { INITIAL_STATE } from 'controllers/log/nestedSteps/constants';
import { buildLogRows, findLogRowIndex, ROW_KIND } from './buildLogRows';
import { LogRow } from './logRows';
import { useLogsVirtualizer } from './useLogsVirtualizer';
import { getPadding } from './utils';
import styles from './logRows.scss';

const cx = classNames.bind(styles);

const isStep = (item) => 'hasContent' in item;

// Keeps the place of the user when "load previous" adds rows above: the first log row the step had
// before the load is brought back to the centre of the view once the step is loaded. A failed load
// adds no rows and does not move the view.
const useLoadPreviousAnchor = (nestedSteps, scrollToLog) => {
  const [anchor, setAnchorState] = useState(null);
  const scrolledAnchorRef = useRef(null);

  const setAnchor = useCallback((stepId, content) => {
    const logId = content.find((item) => !isStep(item))?.id;
    setAnchorState(
      logId === undefined
        ? null
        : { stepId, logId, contentLength: content.length, sawLoading: false },
    );
  }, []);

  const { loading, content } = anchor ? nestedSteps[anchor.stepId] || INITIAL_STATE : INITIAL_STATE;
  if (anchor && loading && !anchor.sawLoading) {
    // the request has started: the step is loaded when it stops loading
    setAnchorState({ ...anchor, sawLoading: true });
  }
  const stopped = !!anchor && anchor.sawLoading && !loading;
  const loaded = stopped && content.length > anchor.contentLength;
  if (stopped && !loaded) {
    // the request failed: nothing was added above
    setAnchorState(null);
  }

  useEffect(() => {
    if (loaded && scrolledAnchorRef.current !== anchor) {
      scrolledAnchorRef.current = anchor;
      scrollToLog(anchor.logId);
    }
  }, [loaded, anchor, scrollToLog]);

  return { anchorId: anchor ? anchor.logId : null, setAnchor };
};

// Keeps the place of the user when "load current step" adds the pages of the step around its
// loaded rows: the first row the step had before the load stays where it was on the screen until
// the step is loaded (the row at the top of the view can be the step header above the new rows).
const useLoadCurrentStepAnchor = (nestedSteps, keepRowInPlace) => {
  const [stepLoad, setStepLoad] = useState(null);

  const keepFirstRowInPlace = useCallback(
    (stepId) => {
      const [first] = (nestedSteps[stepId] || INITIAL_STATE).content;
      if (!first) {
        return;
      }
      setStepLoad({ stepId, sawLoading: false });
      keepRowInPlace(`${isStep(first) ? ROW_KIND.STEP_HEADER : ROW_KIND.LOG}-${first.id}`);
    },
    [nestedSteps, keepRowInPlace],
  );

  const loading = stepLoad ? (nestedSteps[stepLoad.stepId] || INITIAL_STATE).loading : false;
  if (stepLoad && loading && !stepLoad.sawLoading) {
    setStepLoad({ ...stepLoad, sawLoading: true });
  } else if (stepLoad && stepLoad.sawLoading && !loading) {
    // the rows of the step are in place: the row at the top of the view is kept from now on
    setStepLoad(null);
    keepRowInPlace(null);
  }

  return keepFirstRowInPlace;
};

const getRowKey = (item) => `${isStep(item) ? ROW_KIND.STEP_HEADER : ROW_KIND.LOG}-${item.id}`;

// Keeps the keyboard focus in the logs after "load previous/next": when the focused load button is
// unmounted by the load (the virtualised grid renders only the rows around the view), the newly
// loaded row next to the rows the step had gets the focus once it is mounted; a load button that
// stays mounted keeps the focus.
const useFocusAfterLoad = (nestedSteps) => {
  const [load, setLoad] = useState(null);
  const pendingRef = useRef(false);

  const startLoad = useCallback(
    (stepId, loadDirection) => {
      const { content } = nestedSteps[stepId] || INITIAL_STATE;
      const boundary = loadDirection === PREVIOUS ? content[0] : content[content.length - 1];
      pendingRef.current = !!boundary;
      setLoad(
        boundary ? { stepId, boundaryId: boundary.id, previous: loadDirection === PREVIOUS } : null,
      );
    },
    [nestedSteps],
  );

  const { loading, content } = load ? nestedSteps[load.stepId] || INITIAL_STATE : INITIAL_STATE;
  if (load && loading && !load.sawLoading) {
    setLoad({ ...load, sawLoading: true });
  }
  let focusRowKey = null;
  if (load && load.sawLoading && !loading) {
    const index = content.findIndex(({ id }) => id === load.boundaryId);
    const item = index < 0 ? undefined : content[load.previous ? index - 1 : index + 1];
    focusRowKey = item ? getRowKey(item) : null;
  }

  // called when the row is mounted, after the rows unmounted in the same update are removed
  const focusRowRef = useCallback((element) => {
    if (!element || !pendingRef.current) {
      return;
    }
    pendingRef.current = false;
    const { activeElement } = document;
    if (!activeElement || activeElement === document.body) {
      element.setAttribute('tabindex', '-1');
      element.focus({ preventScroll: true });
    }
  }, []);

  return { startLoad, focusRowKey, focusRowRef };
};

const LogsGridBodyComponent = ({
  tracking,
  data,
  nestedStepHeader,
  nestedView,
  grouped,
  groupHeader,
  groupFunction,
  gridRowClassName,
  logsSize,
  layoutKey,
  ...rowProps
}) => {
  const dispatch = useDispatch();
  const nestedSteps = useSelector(nestedStepsSelector);
  const rows = useMemo(() => buildLogRows(data, nestedSteps), [data, nestedSteps]);
  const { eventsInfo = {}, expanded, rowHighlightingConfig = {} } = rowProps;
  const { virtualizer, bodyStartRef, virtual, scrollReady, keepRowInPlace } = useLogsVirtualizer({
    rows,
    layoutKey,
    logsSize,
    scrollContainer: useScrollContainer(),
  });

  // the expanded state of long messages, restored when a row is mounted again; it starts over
  // when the "no logs collapsing" setting changes, as the rows do
  const [expandedState, setExpandedState] = useState({ expanded, rows: new Map() });
  if (expandedState.expanded !== expanded) {
    setExpandedState({ expanded, rows: new Map() });
  }
  const expandedRows = expandedState.rows;
  const onExpandedChange = useCallback(
    (rowId, rowExpanded) => expandedRows.set(rowId, rowExpanded),
    [expandedRows],
  );

  const itemIntoViewRef = useRef(null);
  const scrollToLog = useCallback(
    (logId) => {
      if (virtual) {
        // the row can be far from the rendered ones: the virtualiser scrolls to it
        const index = findLogRowIndex(rows, logId);
        index >= 0 && virtualizer.scrollToIndex(index, { align: 'center' });
      } else {
        itemIntoViewRef.current?.scrollIntoView({ block: 'center' });
      }
      itemIntoViewRef.current = null;
    },
    [virtual, rows, virtualizer],
  );
  const { anchorId, setAnchor } = useLoadPreviousAnchor(nestedSteps, scrollToLog);

  // jump to error / jump to log: the highlighted row is scrolled to once per highlight, the row
  // itself only runs the highlight when it is mounted or updated (its own scrolling is off); the
  // highlight stays pending until the virtualiser has the scroll element of the layout
  const { highlightedRowId, isGridRowHighlighted } = rowHighlightingConfig;
  const highlightTarget = virtual && isGridRowHighlighted ? highlightedRowId : null;
  const scrolledHighlightRef = useRef(null);
  useEffect(() => {
    if (highlightTarget === null || highlightTarget === undefined) {
      scrolledHighlightRef.current = null;
      return;
    }
    if (!scrollReady) {
      return;
    }
    const index = findLogRowIndex(rows, highlightTarget);
    if (scrolledHighlightRef.current !== highlightTarget && index >= 0) {
      scrolledHighlightRef.current = highlightTarget;
      virtualizer.scrollToIndex(index, { align: 'center' });
    }
  }, [highlightTarget, rows, virtualizer, scrollReady]);

  const onToggleStep = useCallback((id) => dispatch(requestNestedStepAction({ id })), [dispatch]);
  const { startLoad, focusRowKey, focusRowRef } = useFocusAfterLoad(nestedSteps);
  const onLoadMore = useCallback(
    (id, loadDirection) => {
      tracking.trackEvent(eventsInfo.getClickOnLoadMore(loadDirection));
      if (loadDirection === PREVIOUS) {
        setAnchor(id, (nestedSteps[id] || INITIAL_STATE).content);
      }
      startLoad(id, loadDirection);
      dispatch(loadMoreNestedStepAction({ id, loadDirection }));
    },
    [dispatch, tracking, eventsInfo, setAnchor, nestedSteps, startLoad],
  );
  const keepFirstStepRowInPlace = useLoadCurrentStepAnchor(nestedSteps, keepRowInPlace);
  const onLoadCurrentStep = useCallback(
    (id) => {
      tracking.trackEvent(eventsInfo.clickOnLoadCurrentStep);
      keepFirstStepRowInPlace(id);
      dispatch(fetchCurrentStepAction({ id }));
    },
    [dispatch, tracking, eventsInfo, keepFirstStepRowInPlace],
  );

  const renderRow = (row, index) => {
    const logRowProps =
      row.kind === ROW_KIND.LOG
        ? {
            initialExpanded: expandedRows.get(row.item.id),
            onExpandedChange,
            ...(row.item.id === anchorId && { itemIntoViewId: anchorId, itemIntoViewRef }),
            ...(virtual && { highlightOnMount: true, scrollOnHighlight: false }),
          }
        : {};

    return (
      <LogRow
        key={row.key}
        row={row}
        rowProps={rowProps}
        stepHeader={nestedStepHeader}
        onToggleStep={onToggleStep}
        onLoadMore={onLoadMore}
        onLoadCurrentStep={onLoadCurrentStep}
        {...(virtual && { measureRef: virtualizer.measureElement, dataIndex: index })}
        {...(row.key === focusRowKey && {
          measureRef: (element) => {
            focusRowRef(element);
            virtual && virtualizer.measureElement(element);
          },
        })}
        {...logRowProps}
      />
    );
  };

  if (!virtual) {
    return rows.map((row, index) => renderRow(row, index));
  }

  const virtualItems = virtualizer.getVirtualItems();
  const padding = getPadding(
    virtualItems,
    virtualizer.getTotalSize(),
    virtualizer.options.scrollMargin,
  );

  // spacer rows stand for the rows that are not rendered, the grid keeps its full height
  return (
    <>
      <div
        ref={bodyStartRef}
        className={cx('spacer')}
        style={{ height: padding.top }}
        aria-hidden
        data-virtual-spacer
      >
        <div className={cx('spacer-cell')} />
      </div>
      {virtualItems.map(({ index }) => renderRow(rows[index], index))}
      <div
        className={cx('spacer')}
        style={{ height: padding.bottom }}
        aria-hidden
        data-virtual-spacer
      >
        <div className={cx('spacer-cell')} />
      </div>
    </>
  );
};
LogsGridBodyComponent.propTypes = {
  tracking: PropTypes.shape({
    trackEvent: PropTypes.func,
  }).isRequired,
  data: PropTypes.array,
  nestedStepHeader: PropTypes.elementType.isRequired,
  nestedView: PropTypes.bool,
  grouped: PropTypes.bool,
  groupHeader: PropTypes.oneOfType([PropTypes.node, PropTypes.elementType]),
  groupFunction: PropTypes.func,
  gridRowClassName: PropTypes.string,
  logsSize: PropTypes.string,
  layoutKey: PropTypes.string,
};
LogsGridBodyComponent.defaultProps = {
  data: [],
  nestedView: true,
  grouped: false,
  groupHeader: null,
  groupFunction: null,
  gridRowClassName: '',
  logsSize: DEFAULT_LOGS_SIZE,
  layoutKey: '',
};

// The rows of the logs grid rendered from a flat row model (log rows, nested step headers and
// "load previous/next" rows) instead of recursive nested grid bodies.
export const LogsGridBody = track()(LogsGridBodyComponent);
