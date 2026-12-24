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
import track from 'react-tracking';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { MarkdownViewer } from 'components/main/markdown';
import { LOG_MESSAGE_HIGHLIGHT_TIMEOUT } from '../../constants';
import { columnPropTypes } from '../../propTypes';
import { GridCell } from './gridCell';
import { CheckboxCell } from './checkboxCell';
import styles from './gridRow.scss';

const cx = classNames.bind(styles);
const DESCRIPTION_INITIAL_HEIGHT = 80;

@track()
export class GridRow extends Component {
  static propTypes = {
    columns: PropTypes.arrayOf(PropTypes.shape(columnPropTypes)),
    value: PropTypes.object,
    selectable: PropTypes.bool,
    selectedItems: PropTypes.arrayOf(PropTypes.object),
    onToggleSelection: PropTypes.func,
    onClickRow: PropTypes.func,
    itemIntoViewRef: PropTypes.shape({
      current: PropTypes.oneOfType([PropTypes.instanceOf(Element), PropTypes.instanceOf(null)]),
    }),
    itemIntoViewId: PropTypes.number,
    changeOnlyMobileLayout: PropTypes.bool,
    rowClassMapper: PropTypes.func,
    tracking: PropTypes.shape({
      trackEvent: PropTypes.func,
      getTrackingData: PropTypes.func,
    }).isRequired,
    eventsInfo: PropTypes.object,
    rowHighlightingConfig: PropTypes.shape({
      onGridRowHighlighted: PropTypes.func,
      isGridRowHighlighted: PropTypes.bool,
      highlightedRowId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
      highlightErrorRow: PropTypes.bool,
    }),
    excludeFromSelection: PropTypes.arrayOf(PropTypes.object),
    gridRowClassName: PropTypes.string,
    level: PropTypes.number,
    descriptionConfig: PropTypes.shape({
      colSpan: PropTypes.number,
      className: PropTypes.string,
    }),
    expanded: PropTypes.bool,
    // expanded state kept outside of the row, restored when the row is mounted again
    initialExpanded: PropTypes.bool,
    onExpandedChange: PropTypes.func,
    // run the highlight when the row is mounted already highlighted (rows can be mounted lazily)
    highlightOnMount: PropTypes.bool,
    // disable the built-in scrollIntoView when the scrolling is done by the owner of the rows
    scrollOnHighlight: PropTypes.bool,
    setHighlighting: PropTypes.func,
    rowStylesMapper: PropTypes.func,
    // lets the owner of the rows measure the row element (virtualised lists)
    measureRef: PropTypes.func,
    dataIndex: PropTypes.number,
  };

  static defaultProps = {
    columns: [],
    value: {},
    selectable: false,
    selectedItems: [],
    onToggleSelection: () => {},
    onClickRow: null,
    changeOnlyMobileLayout: false,
    rowClassMapper: null,
    eventsInfo: {},
    rowHighlightingConfig: {
      onGridRowHighlighted: () => {},
      isGridRowHighlighted: false,
      highlightedRowId: '',
      highlightErrorRow: false,
    },
    excludeFromSelection: [],
    gridRowClassName: '',
    level: 0,
    descriptionConfig: null,
    itemIntoViewRef: null,
    itemIntoViewId: null,
    expanded: false,
    initialExpanded: undefined,
    onExpandedChange: null,
    highlightOnMount: false,
    scrollOnHighlight: true,
    setHighlighting: () => {},
    rowStylesMapper: () => {},
    measureRef: null,
    dataIndex: undefined,
  };

  state = {
    withAccordion: false,
    expanded: this.props.initialExpanded ?? this.props.expanded,
    updateHighlight: true,
    highlightBlockStyle: {},
  };

  componentDidMount() {
    this.handleAccordion();
    this.updateOverflowCellHeight();

    if (this.props.highlightOnMount && this.checkIfTheHighlightNeeded()) {
      this.highLightGridRow();
    }
  }

  componentDidUpdate(prevProps) {
    this.handleAccordion();

    if (prevProps.expanded !== this.props.expanded) {
      this.setState({ expanded: this.props.expanded }, () => {
        this.updateOverflowCellHeight();
        this.props.onExpandedChange?.(this.props.value.id, this.props.expanded);
      });
    }

    if (this.checkIfTheHighlightNeeded()) {
      this.highLightGridRow();
    }
  }

  setupRef = (overflowCell) => {
    this.overflowCell = overflowCell;
  };

  // "expanded" from the grid keeps every row open (the log view without collapsing): the rows
  // have no toggler then, and a row state stored before cannot keep one collapsed
  isExpanded = () => this.props.expanded || this.state.expanded;

  hasToggler = () => this.state.withAccordion && !this.props.expanded;

  updateOverflowCellHeight = () => {
    if (!this.overflowCell || !this.state.withAccordion) {
      return;
    }

    this.overflowCell.style.maxHeight = this.isExpanded()
      ? null
      : `${this.overflowCellMaxHeight}px`;
  };

  setupAccordion = () => {
    this.setState({ withAccordion: true }, () => {
      this.updateOverflowCellHeight();
    });
  };

  getHighlightBlockClasses = () => {
    if (!this.checkIfTheHighlightNeeded()) return '';

    return this.props.rowHighlightingConfig.highlightErrorRow ? 'highlight-error-row' : 'highlight';
  };

  handleRowClick = (e) => this.props.onClickRow(e, this.props.value);

  isItemSelected = () => this.props.selectedItems.some((item) => item.id === this.props.value.id);

  isItemDisabled = () =>
    this.props.excludeFromSelection.some((item) => item.id === this.props.value.id);

  checkIfTheHighlightNeeded = () => {
    const { highlightedRowId, isGridRowHighlighted } = this.props.rowHighlightingConfig;

    return highlightedRowId === this.props.value.id && isGridRowHighlighted;
  };

  rowRef = React.createRef();
  descriptionRef = React.createRef();

  setRowRef = (element) => {
    this.rowRef.current = element;
    this.props.measureRef?.(element);
  };

  highLightGridRow() {
    this.props.setHighlighting(true);
    this.props.scrollOnHighlight &&
      this.rowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const { onGridRowHighlighted } = this.props.rowHighlightingConfig;
    onGridRowHighlighted &&
      setTimeout(() => {
        onGridRowHighlighted();
        this.props.setHighlighting(false);
      }, LOG_MESSAGE_HIGHLIGHT_TIMEOUT);
  }

  removeAccordion = () => {
    this.setState({ withAccordion: false });
    this.overflowCell.style.maxHeight = null;
  };

  handleAccordion = () => {
    if (!this.overflowCell) {
      if (this.state.withAccordion) {
        this.setState({ withAccordion: false });
      }
      return;
    }

    if (
      this.overflowCell.offsetHeight > this.overflowCellMaxHeight ||
      (this.descriptionRef.current &&
        this.descriptionRef.current.offsetHeight > DESCRIPTION_INITIAL_HEIGHT)
    ) {
      !this.state.withAccordion && this.setupAccordion();
    } else if (this.overflowCell.offsetHeight < this.overflowCellMaxHeight) {
      this.state.withAccordion && this.removeAccordion();
    }
  };

  toggleAccordion = () => {
    if (!this.overflowCell) {
      return;
    }

    if (!this.state.expanded && this.props.eventsInfo.clickOnExpandAccordion) {
      this.props.tracking.trackEvent(this.props.eventsInfo.clickOnExpandAccordion);
    }

    this.setState({ expanded: !this.state.expanded }, () => {
      this.updateOverflowCellHeight();
      this.props.onExpandedChange?.(this.props.value.id, this.state.expanded);
    });
  };

  render() {
    const {
      columns,
      value,
      selectable,
      onClickRow,
      changeOnlyMobileLayout,
      rowClassMapper,
      gridRowClassName,
      level,
      descriptionConfig,
      itemIntoViewRef,
      itemIntoViewId,
      rowStylesMapper,
    } = this.props;

    const expanded = this.isExpanded();
    const withToggler = this.hasToggler();
    const customClasses = rowClassMapper?.(value) || {};
    const isSelected = this.isItemSelected();
    const { backgroundColor } = rowStylesMapper(value) || {};

    return (
      <div
        className={cx('grid-row-wrapper', {
          selected: this.isItemSelected(),
          ...customClasses,
        })}
        data-id={value.id}
        data-index={this.props.dataIndex}
        ref={this.setRowRef}
        onClick={onClickRow ? this.handleRowClick : null}
        style={{
          '--background-color': !isSelected && backgroundColor,
        }}
      >
        {withToggler && (
          <div className={cx('accordion-wrapper-mobile')}>
            <div
              className={cx('accordion-toggler-mobile', { rotated: expanded })}
              onClick={this.toggleAccordion}
            />
          </div>
        )}
        <div
          ref={itemIntoViewId === value.id ? itemIntoViewRef : null}
          className={cx(
            'grid-row',
            { 'change-mobile': changeOnlyMobileLayout, [`level-${level}`]: level !== 0 },
            gridRowClassName,
            this.getHighlightBlockClasses(),
          )}
        >
          {columns.map((column, i) => {
            if (column.maxHeight) {
              this.overflowCellMaxHeight = column.maxHeight;
            }
            const cell = (
              <GridCell
                key={column.id || i}
                refFunction={column.maxHeight ? this.setupRef : null}
                mobileWidth={column.mobileWidth}
                value={value}
                id={column.id}
                align={column.align}
                component={column.component}
                formatter={column.formatter}
                title={column.title}
                customProps={column.customProps}
                expanded={expanded}
                toggleExpand={this.toggleAccordion}
                rowSpan={descriptionConfig ? column.rowSpan : null}
                level={i === 0 ? level : 0}
                withAccordion={withToggler}
              />
            );
            return cell;
          })}
          {selectable && (
            <GridCell
              align={'right'}
              component={CheckboxCell}
              value={value}
              customProps={{
                disabled: this.isItemDisabled(),
                selected: this.isItemSelected(),
                onChange: this.props.onToggleSelection,
              }}
              rowSpan={descriptionConfig ? 2 : null}
            />
          )}
        </div>
        {descriptionConfig && !!value.description ? (
          <tr className={cx('description-row')} ref={this.descriptionRef}>
            <td
              colSpan={descriptionConfig.colSpan}
              className={cx(
                'description-cell',
                this.getHighlightBlockClasses(),
                descriptionConfig.className,
              )}
            >
              <div
                className={cx('description')}
                style={{
                  maxHeight: expanded ? 'max-content' : `${DESCRIPTION_INITIAL_HEIGHT}px`,
                }}
              >
                <MarkdownViewer value={value.description} />
              </div>
            </td>
          </tr>
        ) : (
          <tr className={cx('description-row')} ref={this.descriptionRef} />
        )}
        {withToggler && (
          <div className={cx('grid-row')}>
            <div className={cx('accordion-wrapper', { [`level-${level}`]: level !== 0 })}>
              <div className={cx('accordion-block', { expanded }, this.getHighlightBlockClasses())}>
                <div
                  className={cx('accordion-toggler', { rotated: expanded })}
                  onClick={this.toggleAccordion}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
}
