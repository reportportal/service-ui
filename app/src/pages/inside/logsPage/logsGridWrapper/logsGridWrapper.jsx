/*
 * Copyright 2019 EPAM Systems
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

import { Component, Fragment } from 'react';
import track from 'react-tracking';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { scrollEventObserver, BACK_TO_TOP_EVENT } from 'common/observers/scrollObserver';
import { connectRouter, getStorageItem, removeStorageItem } from 'common/utils';
import {
  logItemsSelector,
  logPaginationSelector,
  loadingSelector,
  NAMESPACE,
  LOG_LEVEL_FILTER_KEY,
  LOG_MESSAGE_FILTER_KEY,
  WITH_ATTACHMENTS_FILTER_KEY,
  HIDE_PASSED_LOGS,
  HIDE_EMPTY_STEPS,
  getLogLevel,
  setLogLevel,
  DETAILED_LOG_VIEW,
  logViewModeSelector,
  LOG_STATUS_FILTER_KEY,
  isLogPageWithNestedSteps,
  errorLogsItemsSelector,
  fetchLog,
  RETRY_ID,
  ERROR_LOG_INDEX_KEY,
  MOBITRU_JUMP_LOG_INFO_KEY,
  loadMoreLogsAction,
  fetchLogItemsForPageAction,
  loadedPagesRangeSelector,
  loadingDirectionSelector,
  NEXT,
  PREVIOUS,
} from 'controllers/log';
import { isDefaultLogLevel } from 'controllers/log/utils';
import { withFilter } from 'controllers/filter';
import { withPagination, PAGE_KEY, DEFAULT_PAGINATION, SIZE_KEY } from 'controllers/pagination';
import { withSortingURL, SORTING_ASC } from 'controllers/sorting';
import { logsPaginationEnabledSelector, userIdSelector } from 'controllers/user';
import { filterableLogTypesSelector } from 'controllers/project';
import { PaginationToolbar } from 'components/main/paginationToolbar';
import { LOG_PAGE_EVENTS } from 'components/main/analytics/events';
import { FIRST_PAGE } from './constants';
import { LogsGrid } from '../logsGrid';
import { LogsGridToolbar } from '../logsGridToolbar';
import { SauceLabsSection } from '../sauceLabsSection';
import { calculateNextIndex } from './utils';

@connect(
  (state) => ({
    logItems: logItemsSelector(state),
    loading: loadingSelector(state),
    userId: userIdSelector(state),
    logViewMode: logViewModeSelector(state),
    isNestedStepView: isLogPageWithNestedSteps(state),
    errorLogs: errorLogsItemsSelector(state),
    logsPaginationEnabled: logsPaginationEnabledSelector(state),
    loadedPagesRange: loadedPagesRangeSelector(state),
    loadingDirection: loadingDirectionSelector(state),
    filterableLogLevels: filterableLogTypesSelector(state),
  }),
  { fetchLog, loadMoreLogsAction, fetchLogItemsForPageAction },
)
@withSortingURL({
  defaultFields: ['logTime'],
  defaultDirection: SORTING_ASC,
  namespace: NAMESPACE,
})
@withFilter({
  filterKey: LOG_MESSAGE_FILTER_KEY,
  namespace: NAMESPACE,
})
@withPagination({
  paginationSelector: logPaginationSelector,
  namespace: NAMESPACE,
})
@connectRouter(
  (query) => ({
    logLevelName: query[LOG_LEVEL_FILTER_KEY],
    logStatus: query[LOG_STATUS_FILTER_KEY],
    withAttachments: query[WITH_ATTACHMENTS_FILTER_KEY],
    hideEmptySteps: query[HIDE_EMPTY_STEPS],
    hidePassedLogs: query[HIDE_PASSED_LOGS],
    retryId: query[RETRY_ID],
  }),
  {
    onChangeLogLevel: (userId, logLevel) => {
      setLogLevel(userId, logLevel);
      return {
        [LOG_LEVEL_FILTER_KEY]: isDefaultLogLevel(logLevel) ? undefined : logLevel.name,
        [PAGE_KEY]: 1,
      };
    },
    onChangeWithAttachments: (withAttachments) => {
      return { [WITH_ATTACHMENTS_FILTER_KEY]: withAttachments || undefined };
    },
    onChangeHideEmptySteps: (hideEmptySteps) => {
      return { [HIDE_EMPTY_STEPS]: hideEmptySteps || undefined };
    },
    onChangeHidePassedLogs: (hidePassedLogs) => {
      return { [HIDE_PASSED_LOGS]: hidePassedLogs || undefined };
    },
    onChangeLogStatusFilter: (status) => ({
      [LOG_STATUS_FILTER_KEY]: status || undefined,
    }),
  },
  { namespace: NAMESPACE },
)
@track()
export class LogsGridWrapper extends Component {
  static propTypes = {
    tracking: PropTypes.shape({
      trackEvent: PropTypes.func,
      getTrackingData: PropTypes.func,
    }).isRequired,
    userId: PropTypes.string.isRequired,
    logItems: PropTypes.array,
    activePage: PropTypes.number,
    itemCount: PropTypes.number,
    pageCount: PropTypes.number,
    pageSize: PropTypes.number,
    onChangePage: PropTypes.func,
    onChangePageSize: PropTypes.func,
    loading: PropTypes.bool,
    filter: PropTypes.string,
    onFilterChange: PropTypes.func,
    sortingColumn: PropTypes.string,
    sortingDirection: PropTypes.string,
    onChangeSorting: PropTypes.func,
    onChangeLogLevel: PropTypes.func,
    onChangeWithAttachments: PropTypes.func,
    onChangeHideEmptySteps: PropTypes.func,
    onChangeHidePassedLogs: PropTypes.func,
    logViewMode: PropTypes.string,
    onChangeLogStatusFilter: PropTypes.func,
    isNestedStepView: PropTypes.bool,
    logLevelName: PropTypes.string,
    logStatus: PropTypes.string,
    withAttachments: PropTypes.string,
    hideEmptySteps: PropTypes.string,
    hidePassedLogs: PropTypes.string,
    retryId: PropTypes.string,
    isSauceLabsIntegrationView: PropTypes.bool.isRequired,
    errorLogs: PropTypes.array,
    fetchLog: PropTypes.func,
    logsPaginationEnabled: PropTypes.bool,
    loadedPagesRange: PropTypes.object,
    loadMoreLogsAction: PropTypes.func,
    fetchLogItemsForPageAction: PropTypes.func,
    loadingDirection: PropTypes.string,
    className: PropTypes.string,
    filterableLogLevels: PropTypes.array,
  };

  static defaultProps = {
    logItems: [],
    activePage: DEFAULT_PAGINATION[PAGE_KEY],
    itemCount: 0,
    pageCount: 0,
    pageSize: DEFAULT_PAGINATION[SIZE_KEY],
    onChangePage: () => {},
    onChangePageSize: () => {},
    loading: false,
    filter: '',
    onFilterChange: () => {},
    sortingColumn: '',
    sortingDirection: '',
    onChangeSorting: () => {},
    onChangeLogLevel: () => {},
    onChangeWithAttachments: () => {},
    onChangeHideEmptySteps: () => {},
    onChangeHidePassedLogs: () => {},
    logViewMode: DETAILED_LOG_VIEW,
    onChangeLogStatusFilter: () => {},
    isNestedStepView: false,
    logLevelName: '',
    logStatus: null,
    withAttachments: undefined,
    hideEmptySteps: undefined,
    hidePassedLogs: undefined,
    retryId: undefined,
    errorLogs: [],
    fetchLog: () => {},
    logsPaginationEnabled: true,
    loadedPagesRange: { start: 1, end: 1 },
    loadMoreLogsAction: () => {},
    fetchLogItemsForPageAction: () => {},
    loadingDirection: null,
    className: '',
    filterableLogLevels: [],
  };

  constructor(props) {
    super(props);
    this.state = {
      errorLogIndex: null,
      rowHighlightingConfig: this.createRowHighlightingConfig(null, false),
      isSauceLabsIntegrationView: false,
    };
  }

  componentDidMount() {
    if (this.props.logViewMode === DETAILED_LOG_VIEW) {
      const errorLogId = getStorageItem(ERROR_LOG_INDEX_KEY);
      if (errorLogId) {
        const { errorLogs } = this.props;
        const errorLogIndex = errorLogs.findIndex(({ id }) => id === errorLogId);
        removeStorageItem(ERROR_LOG_INDEX_KEY);
        const fetchLogCb = () =>
          this.setState({
            errorLogIndex,
            rowHighlightingConfig: this.createRowHighlightingConfig(
              errorLogs[errorLogIndex]?.id,
              true,
            ),
          });
        this.props.fetchLog(errorLogs[errorLogIndex], fetchLogCb);
      } else {
        try {
          const mobitruJumpLogInfo = getStorageItem(MOBITRU_JUMP_LOG_INFO_KEY);
          if (mobitruJumpLogInfo) {
            const { logInfo, logId, shouldClearSearchFilter } = mobitruJumpLogInfo;
            removeStorageItem(MOBITRU_JUMP_LOG_INFO_KEY);
            const fetchMobitruLogCb = () => {
              this.setState({
                rowHighlightingConfig: this.createRowHighlightingConfig(+logId, true),
              });
            };

            this.props.fetchLog(logInfo, fetchMobitruLogCb, shouldClearSearchFilter);
          }
        } catch {
          removeStorageItem(MOBITRU_JUMP_LOG_INFO_KEY);
        }
      }
    }

    this.backToTopListener = scrollEventObserver.subscribe(BACK_TO_TOP_EVENT, () => {
      if (!this.props.logsPaginationEnabled) {
        this.props.fetchLogItemsForPageAction(FIRST_PAGE);
      }
    });
  }

  componentDidUpdate(prevProps) {
    if (this.props.logViewMode === DETAILED_LOG_VIEW) {
      if (
        this.props.logLevelName !== prevProps.logLevelName ||
        this.props.logStatus !== prevProps.logStatus ||
        this.props.withAttachments !== prevProps.withAttachments ||
        this.props.hideEmptySteps !== prevProps.hideEmptySteps ||
        this.props.hidePassedLogs !== prevProps.hidePassedLogs ||
        this.props.retryId !== prevProps.retryId ||
        this.props.sortingDirection !== prevProps.sortingDirection ||
        this.props.filter !== prevProps.filter ||
        this.props.pageSize !== prevProps.pageSize
      ) {
        this.setState({
          errorLogIndex: null,
          rowHighlightingConfig: this.createRowHighlightingConfig(null, false),
        });
      }
    }
  }

  componentWillUnmount() {
    if (this.backToTopListener) {
      this.backToTopListener.unsubscribe();
    }
  }

  // The rows are memoised and get the config as a prop: it is a new object only when a highlight
  // starts or ends, also when the same row is highlighted again.
  createRowHighlightingConfig(highlightedRowId, isGridRowHighlighted) {
    return {
      highlightedRowId,
      isGridRowHighlighted,
      onGridRowHighlighted: this.handleGridRowHighlighted,
      highlightErrorRow: true,
    };
  }

  handleGridRowHighlighted = () =>
    this.setState(({ rowHighlightingConfig }) => ({
      rowHighlightingConfig: this.createRowHighlightingConfig(
        rowHighlightingConfig.highlightedRowId,
        false,
      ),
    }));

  highlightErrorLog = (direction) => {
    this.props.tracking.trackEvent(LOG_PAGE_EVENTS.getClickOnHighlightErrorLogEvent(!!direction));

    const { errorLogs } = this.props;
    const { errorLogIndex } = this.state;
    const nextErrorLogIndex = calculateNextIndex(errorLogs, errorLogIndex, direction);

    const fetchLogCb = () =>
      this.setState({
        errorLogIndex: nextErrorLogIndex,
        rowHighlightingConfig: this.createRowHighlightingConfig(
          errorLogs[nextErrorLogIndex]?.id,
          true,
        ),
      });

    this.props.fetchLog(errorLogs[nextErrorLogIndex], fetchLogCb);
  };

  handleJumpToLog = (logItem) => {
    this.props.tracking.trackEvent(LOG_PAGE_EVENTS.clickJumpToLog('all_logs'));

    const fetchLogCb = () =>
      this.setState({
        rowHighlightingConfig: this.createRowHighlightingConfig(logItem.id, true),
      });

    this.props.fetchLog(logItem, fetchLogCb, true);
  };

  handleFooterPaginationChange = (nextPage) => {
    this.props.tracking.trackEvent(LOG_PAGE_EVENTS.getClickLogPaginationEvent('footer_toolbar'));
    this.props.onChangePage(nextPage);
  };

  handleFooterPageSizeChange = (nextPageSize) => {
    this.props.tracking.trackEvent(LOG_PAGE_EVENTS.getChooseLogPaginationPagesEvent(nextPageSize));
    this.props.onChangePageSize(nextPageSize);
  };

  loadNext = () => this.props.loadMoreLogsAction(NEXT);

  loadPrevious = () => this.props.loadMoreLogsAction(PREVIOUS);

  getLoadNextCb = () => {
    const { logsPaginationEnabled, loadedPagesRange, pageCount } = this.props;
    return !logsPaginationEnabled && loadedPagesRange.end < pageCount ? this.loadNext : undefined;
  };

  getLoadPreviousCb = () => {
    const { logsPaginationEnabled, loadedPagesRange } = this.props;
    return !logsPaginationEnabled && loadedPagesRange.start > 1 ? this.loadPrevious : undefined;
  };

  render() {
    const {
      logItems,
      userId,
      activePage,
      itemCount,
      pageCount,
      pageSize,
      onChangePage,
      loading,
      filter,
      logLevelName,
      onFilterChange,
      sortingColumn,
      sortingDirection,
      onChangeSorting,
      onChangeLogLevel,
      onChangeWithAttachments,
      onChangeHideEmptySteps,
      onChangeHidePassedLogs,
      logViewMode,
      logStatus,
      onChangeLogStatusFilter,
      isNestedStepView,
      withAttachments,
      hideEmptySteps,
      hidePassedLogs,
      isSauceLabsIntegrationView,
      errorLogs,
      logsPaginationEnabled,
      loadingDirection,
      className,
      filterableLogLevels,
    } = this.props;

    return (
      <div className={className}>
        {isSauceLabsIntegrationView ? (
          <SauceLabsSection />
        ) : (
          <Fragment>
            <LogsGridToolbar
              activePage={activePage}
              pageCount={pageCount}
              onChangePage={onChangePage}
              logLevel={getLogLevel(userId, filterableLogLevels, logLevelName)}
              onChangeLogLevel={onChangeLogLevel}
              withAttachments={Boolean(withAttachments)}
              isEmptyStepsHidden={Boolean(hideEmptySteps)}
              isPassedLogsHidden={Boolean(hidePassedLogs)}
              onChangeWithAttachments={onChangeWithAttachments}
              onHideEmptySteps={onChangeHideEmptySteps}
              onHidePassedLogs={onChangeHidePassedLogs}
              logPageMode={logViewMode}
              errorLogs={errorLogs}
              highlightErrorLog={this.highlightErrorLog}
              errorLogIndex={this.state.errorLogIndex}
              logLevels={filterableLogLevels}
            >
              {({ markdownMode, consoleView, rawHeaderCellStylesConfig }) => (
                <LogsGrid
                  logItems={logItems}
                  loading={loading}
                  filter={filter}
                  onFilterChange={onFilterChange}
                  sortingColumn={sortingColumn}
                  sortingDirection={sortingDirection}
                  onChangeSorting={onChangeSorting}
                  markdownMode={markdownMode}
                  logStatus={logStatus}
                  onChangeLogStatusFilter={onChangeLogStatusFilter}
                  consoleView={consoleView}
                  isNestedStepView={isNestedStepView}
                  rowHighlightingConfig={this.state.rowHighlightingConfig}
                  rawHeaderCellStylesConfig={rawHeaderCellStylesConfig}
                  loadNext={this.getLoadNextCb()}
                  loadPrevious={this.getLoadPreviousCb()}
                  loadingDirection={loadingDirection}
                  onJumpToLog={this.handleJumpToLog}
                />
              )}
            </LogsGridToolbar>
            {logsPaginationEnabled && !!pageCount && logItems && !!logItems.length && !loading && (
              <PaginationToolbar
                activePage={activePage}
                itemCount={itemCount}
                pageCount={pageCount}
                pageSize={pageSize}
                onChangePage={this.handleFooterPaginationChange}
                onChangePageSize={this.handleFooterPageSizeChange}
              />
            )}
          </Fragment>
        )}
      </div>
    );
  }
}
