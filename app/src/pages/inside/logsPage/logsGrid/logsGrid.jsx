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

import React, { Component } from 'react';
import PropTypes from 'prop-types';
import { connect, shallowEqual } from 'react-redux';
import { defaultMemoize } from 'reselect';
import classNames from 'classnames/bind';
import { injectIntl, defineMessages } from 'react-intl';
import Parser from 'html-react-parser';
import { Grid } from 'components/main/grid';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { LOG_PAGE_EVENTS } from 'components/main/analytics/events';
import {
  logsSizeSelector,
  noLogsCollapsingSelector,
  logsColorizedBackgroundSelector,
} from 'controllers/user';
import { logTypesSelector } from 'controllers/project';
import { getLogLevelStyles } from 'controllers/log/storageUtils';
import ArrowIcon from 'common/img/arrow-down-inline.svg';
import { NoItemMessage } from 'components/main/noItemMessage';
import { DEFAULT_LOGS_SIZE } from 'common/constants/logsSettings';
import { FlexibleLogTime } from './flexibleLogTime';
import { LogMessageSearch } from './logMessageSearch';
import { LogMessageBlock } from './logMessageBlock';
import { AttachmentBlock } from './attachmentBlock';
import { NestedStepHeader } from './nestedStepHeader';
import { LogStatusBlock } from './logStatusBlock';
import { LogsGridBody } from './virtual';
import { LOGS_VIRTUALIZATION_ENABLED } from './constants';
import styles from './logsGrid.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  timeColumnTitle: {
    id: 'LogsGrid.timeColumnTitle',
    defaultMessage: 'Time',
  },
  statusColumnTitle: {
    id: 'LogsGrid.statusColumnTitle',
    defaultMessage: 'Status',
  },
  noResults: {
    id: 'LogsGrid.noResults',
    defaultMessage: 'No results found',
  },
});
const TIME_COLUMN_ID = 'logTime';
const STATUS_COLUMN_ID = 'status';
const LOGS_GRID_EVENTS_INFO = {
  clickOnExpandAccordion: LOG_PAGE_EVENTS.EXPAND_LOG_MSG,
  getClickOnLoadMore: LOG_PAGE_EVENTS.getClickOnLoadMoreLogsEvent,
  clickOnLoadCurrentStep: LOG_PAGE_EVENTS.LOAD_CURRENT_STEP,
};

const MessageColumn = ({ className, value, customProps, withAccordion, ...rest }) => {
  const { consoleView, logsSize = DEFAULT_LOGS_SIZE, logLevels = [] } = customProps;
  const { labelColor, textColor, textStyle } = getLogLevelStyles(value?.level, logLevels);

  return (
    <div
      className={cx('message-column', `column-size-${logsSize}`, className, {
        console: consoleView,
        'with-accordion': withAccordion,
        bold: textStyle === 'bold',
      })}
      style={{
        '--label-color': labelColor,
        '--text-color': textColor,
      }}
    >
      <LogMessageBlock value={value} customProps={customProps} {...rest} />
    </div>
  );
};
MessageColumn.propTypes = {
  className: PropTypes.string.isRequired,
  customProps: PropTypes.object,
  value: PropTypes.object,
  withAccordion: PropTypes.bool,
};
MessageColumn.defaultProps = {
  customProps: {},
  value: {},
  withAccordion: false,
};

const AttachmentColumn = ({ className, value, customProps }) => {
  const { mobile, consoleView: console, logsSize = DEFAULT_LOGS_SIZE } = customProps;

  return (
    <div
      className={cx('attachment-column', `column-size-${logsSize}`, className, { mobile, console })}
    >
      {value.binaryContent?.contentType && (
        <AttachmentBlock customProps={customProps} value={value.binaryContent} />
      )}
    </div>
  );
};
AttachmentColumn.propTypes = {
  className: PropTypes.string.isRequired,
  customProps: PropTypes.object,
  value: PropTypes.object,
};
AttachmentColumn.defaultProps = {
  customProps: {},
  value: {},
};

const StatusColumn = ({ className, customProps }) => {
  const { logsSize = DEFAULT_LOGS_SIZE } = customProps;

  return <div className={cx(className, `column-size-${logsSize}`)} />;
};
StatusColumn.propTypes = {
  className: PropTypes.string.isRequired,
  customProps: PropTypes.object,
};
StatusColumn.defaultProps = {
  customProps: {},
};

const TimeColumn = ({ className, value, customProps }) => {
  const { mobile, logsSize = DEFAULT_LOGS_SIZE, logLevels = [] } = customProps;
  const { textColor, textStyle } = getLogLevelStyles(value?.level, logLevels);

  return (
    <div
      className={cx('time-column', className, `column-size-${logsSize}`, {
        mobile,
        bold: textStyle === 'bold',
      })}
      style={{
        '--text-color': textColor,
      }}
    >
      <FlexibleLogTime time={value.time} />
    </div>
  );
};
TimeColumn.propTypes = {
  className: PropTypes.string.isRequired,
  customProps: PropTypes.object,
  value: PropTypes.object,
};
TimeColumn.defaultProps = {
  customProps: {},
  value: {},
};

const LogMessageSearchCell = ({ className, rawStylesConfig, ...rest }) => (
  <div className={className} style={rawStylesConfig}>
    <LogMessageSearch {...rest} />
  </div>
);
LogMessageSearchCell.propTypes = {
  className: PropTypes.string,
  rawStylesConfig: PropTypes.object,
};
LogMessageSearchCell.defaultProps = {
  className: '',
  rawStylesConfig: {},
};
const LogStatusCell = ({ className, rawStylesConfig, ...props }) => (
  <div className={className} style={rawStylesConfig}>
    <LogStatusBlock {...props} />
  </div>
);
LogStatusCell.propTypes = {
  className: PropTypes.string,
  rawStylesConfig: PropTypes.object,
};
LogStatusCell.defaultProps = {
  className: '',
  rawStylesConfig: {},
};

@connect((state) => ({
  noLogsCollapsing: noLogsCollapsingSelector(state),
  logsSize: logsSizeSelector(state),
  logLevels: logTypesSelector(state),
  logsColorizedBackground: logsColorizedBackgroundSelector(state),
}))
@injectIntl
export class LogsGrid extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    logItems: PropTypes.arrayOf(PropTypes.object),
    loading: PropTypes.bool,
    filter: PropTypes.string,
    onFilterChange: PropTypes.func,
    sortingColumn: PropTypes.string,
    sortingDirection: PropTypes.string,
    onChangeSorting: PropTypes.func,
    consoleView: PropTypes.bool,
    markdownMode: PropTypes.bool,
    logStatus: PropTypes.string,
    onChangeLogStatusFilter: PropTypes.func,
    isNestedStepView: PropTypes.bool,
    rowHighlightingConfig: PropTypes.shape({
      isGridRowHighlighted: PropTypes.bool,
      highlightedRowId: PropTypes.number,
      highlightErrorRow: PropTypes.bool,
    }),
    rawHeaderCellStylesConfig: PropTypes.object,
    noLogsCollapsing: PropTypes.bool,
    loadNext: PropTypes.func,
    loadPrevious: PropTypes.func,
    loadingDirection: PropTypes.string,
    logsSize: PropTypes.string,
    onJumpToLog: PropTypes.func,
    logLevels: PropTypes.array,
    logsColorizedBackground: PropTypes.bool,
  };

  static defaultProps = {
    logItems: [],
    loading: false,
    filter: '',
    onFilterChange: () => {},
    sortingColumn: '',
    sortingDirection: '',
    onChangeSorting: () => {},
    consoleView: false,
    markdownMode: false,
    logStatus: null,
    onChangeLogStatusFilter: () => {},
    isNestedStepView: false,
    rowHighlightingConfig: {},
    rawHeaderCellStylesConfig: {},
    noLogsCollapsing: false,
    loadingDirection: null,
    logsSize: DEFAULT_LOGS_SIZE,
    onJumpToLog: null,
    logLevels: [],
  };

  // The rows are memoised: the columns and the row mappers get a new identity only when something
  // they are built from changes, otherwise every loaded row is rendered again.
  getConsoleViewColumns = defaultMemoize((columnsConfig) => {
    const { logsSize, onJumpToLog, logLevels, rawHeaderCellStylesConfig } = columnsConfig;
    return [
      {
        id: 'attachment',
        component: AttachmentColumn,
        customProps: {
          consoleView: true,
          rawHeaderCellStylesConfig,
          logsSize,
          gridHeaderCellStyles: cx(
            'header',
            'attachment-column-header',
            'console',
            `column-size-${logsSize}`,
          ),
        },
      },
      {
        id: TIME_COLUMN_ID,
        sortable: true,
        title: {
          component: this.renderConsoleViewHeader,
        },
        customProps: {
          consoleView: true,
          rawHeaderCellStylesConfig,
          logsSize,
          gridHeaderCellStyles: cx('header', `column-size-${logsSize}`),
          onJumpToLog,
          logLevels,
        },
        component: MessageColumn,
      },
      {
        id: 'mobileTime',
        component: TimeColumn,
        customProps: {
          mobile: true,
          rawHeaderCellStylesConfig,
          logsSize,
          gridHeaderCellStyles: cx('header', 'mobile', `column-size-${logsSize}`),
        },
      },
    ];
  }, shallowEqual);

  getDefaultViewColumns = defaultMemoize((columnsConfig) => {
    const {
      intl,
      isNestedStepView,
      rawHeaderCellStylesConfig,
      logsSize,
      onJumpToLog,
      logLevels,
      markdownMode,
      filter,
      onFilterChange,
      logStatus,
      onChangeLogStatusFilter,
    } = columnsConfig;
    const statusColumn = {
      id: STATUS_COLUMN_ID,
      title: {
        full: intl.formatMessage(messages.statusColumnTitle),
        component: LogStatusCell,
        componentProps: {
          logStatus,
          onChangeLogStatusFilter,
          rawStylesConfig: rawHeaderCellStylesConfig,
        },
      },
      sortable: true,
      component: StatusColumn,
      customProps: {
        logsSize,
        gridHeaderCellStyles: cx('header', 'status-column-header', `column-size-${logsSize}`),
      },
    };
    const columns = [
      {
        id: 'logMessage',
        title: {
          component: LogMessageSearchCell,
          componentProps: {
            filter,
            onFilterChange,
            rawStylesConfig: rawHeaderCellStylesConfig,
          },
        },
        sortable: true,
        maxHeight: 200,
        component: MessageColumn,
        customProps: {
          markdownMode,
          logsSize,
          gridHeaderCellStyles: cx('header', `column-size-${logsSize}`),
          onJumpToLog,
          logLevels,
        },
      },
      {
        id: 'attachment',
        component: AttachmentColumn,
        customProps: {
          rawHeaderCellStylesConfig,
          logsSize,
          gridHeaderCellStyles: cx('header', 'attachment-column-header', `column-size-${logsSize}`),
        },
      },
      {
        id: TIME_COLUMN_ID,
        title: {
          full: intl.formatMessage(messages.timeColumnTitle),
        },
        sortable: true,
        component: TimeColumn,
        sortingEventInfo: LOG_PAGE_EVENTS.TIME_SORTING,
        customProps: {
          rawHeaderCellStylesConfig,
          logsSize,
          gridHeaderCellStyles: cx('header', 'time-column-header', `column-size-${logsSize}`),
          logLevels,
        },
      },
    ];
    if (isNestedStepView) {
      columns.splice(2, 0, statusColumn);
    }
    return columns;
  }, shallowEqual);

  getColumns = () => {
    const { consoleView, logsSize, onJumpToLog, logLevels, rawHeaderCellStylesConfig } = this.props;
    const commonConfig = { logsSize, onJumpToLog, logLevels, rawHeaderCellStylesConfig };
    if (consoleView) {
      return this.getConsoleViewColumns(commonConfig);
    }

    const {
      intl,
      isNestedStepView,
      markdownMode,
      filter,
      onFilterChange,
      logStatus,
      onChangeLogStatusFilter,
    } = this.props;
    return this.getDefaultViewColumns({
      ...commonConfig,
      intl,
      isNestedStepView,
      markdownMode,
      filter,
      onFilterChange,
      logStatus,
      onChangeLogStatusFilter,
    });
  };

  createRowClassMapper = defaultMemoize((consoleView, logsSize) => () => ({
    log: true,
    'row-console': consoleView,
    [`log-size-${logsSize}`]: logsSize,
  }));

  createRowStylesMapper = defaultMemoize((logLevels, logsColorizedBackground) => (value) => {
    const { backgroundColor } = getLogLevelStyles(value?.level, logLevels);
    return {
      backgroundColor: logsColorizedBackground && backgroundColor,
    };
  });

  renderConsoleViewHeader = (cellProps) => {
    const { className, style: cellClassName } = cellProps;
    const { intl, sortingColumn, sortingDirection, onChangeSorting, filter, onFilterChange } =
      this.props;

    return (
      <div className={className} style={cellClassName}>
        <div className={cx('console-view-header')}>
          <div
            className={cx('time-header', {
              [`sorting-${sortingDirection.toLowerCase()}`]: sortingDirection,
              'sorting-active': sortingColumn === TIME_COLUMN_ID,
            })}
            onClick={() => onChangeSorting(TIME_COLUMN_ID)}
          >
            {intl.formatMessage(messages.timeColumnTitle)}
            <div className={cx('arrow')}>{Parser(ArrowIcon)}</div>
          </div>
          <LogMessageSearch filter={filter} onFilterChange={onFilterChange} />
        </div>
      </div>
    );
  };

  renderNestedStepHeader = (props) => (
    <NestedStepHeader
      {...props}
      markdownMode={this.props.markdownMode}
      logsSize={this.props.logsSize}
    />
  );

  renderBody = (bodyProps) => {
    const { logsSize, consoleView, markdownMode, noLogsCollapsing } = this.props;

    return (
      <LogsGridBody
        {...bodyProps}
        logsSize={logsSize}
        layoutKey={`${logsSize}:${consoleView}:${markdownMode}:${noLogsCollapsing}`}
      />
    );
  };

  render() {
    const {
      intl,
      noLogsCollapsing,
      consoleView,
      logsSize,
      logLevels,
      logsColorizedBackground,
      logItems,
      loading,
      sortingColumn,
      sortingDirection,
      onChangeSorting,
      rowHighlightingConfig,
      loadNext,
      loadPrevious,
      loadingDirection,
    } = this.props;

    return (
      <div className={cx('logs-grid')}>
        <Grid
          columns={this.getColumns()}
          data={logItems}
          rowClassMapper={this.createRowClassMapper(consoleView, logsSize)}
          changeOnlyMobileLayout
          loading={loading}
          sortingColumn={sortingColumn}
          sortingDirection={sortingDirection}
          onChangeSorting={onChangeSorting}
          nestedStepHeader={this.renderNestedStepHeader}
          rowHighlightingConfig={rowHighlightingConfig}
          nestedView
          eventsInfo={LOGS_GRID_EVENTS_INFO}
          expanded={noLogsCollapsing}
          loadNext={loadNext}
          loadPrevious={loadPrevious}
          loadingDirection={loadingDirection}
          rowStylesMapper={this.createRowStylesMapper(logLevels, logsColorizedBackground)}
          highlightOnMount
          {...(LOGS_VIRTUALIZATION_ENABLED && {
            renderBody: this.renderBody,
            className: cx('virtual-grid'),
          })}
        />
        {!logItems.length && !loading && (
          <NoItemMessage message={intl.formatMessage(COMMON_LOCALE_KEYS.NO_RESULTS)} />
        )}
      </div>
    );
  }
}
