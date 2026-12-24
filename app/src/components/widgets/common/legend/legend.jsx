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
import classNames from 'classnames/bind';
import PropTypes from 'prop-types';
import { connect } from 'react-redux';
import { defectTypesSelector } from 'controllers/project';
import { injectIntl } from 'react-intl';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { getItemColor, getItemName, getItemNameConfig } from '../utils';
import { messages } from '../messages';
import { getLegendRowsHeight, LEGEND_ROW_GAP } from './legendLayout';
import { LegendItemName } from './legendItemName';
import styles from './legend.scss';

const cx = classNames.bind(styles);

@connect((state) => ({
  defectTypes: defectTypesSelector(state),
}))
@injectIntl
export class Legend extends Component {
  static propTypes = {
    intl: PropTypes.object.isRequired,
    defectTypes: PropTypes.object.isRequired,
    items: PropTypes.array,
    colors: PropTypes.object,
    noTotal: PropTypes.bool,
    disabled: PropTypes.bool,
    clickable: PropTypes.bool,
    onClick: PropTypes.func,
    onMouseOver: PropTypes.func,
    onMouseOut: PropTypes.func,
    customBlock: PropTypes.node,
    uncheckedLegendItems: PropTypes.array,
    className: PropTypes.string,
    markClassName: PropTypes.string,
    getColor: PropTypes.func,
    minHeight: PropTypes.number,
    maxHeight: PropTypes.number,
    rowGap: PropTypes.number,
    contentRef: PropTypes.func,
  };

  static defaultProps = {
    items: [],
    colors: {},
    noTotal: false,
    disabled: false,
    clickable: true,
    onClick: () => {},
    onMouseOver: () => {},
    onMouseOut: () => {},
    customBlock: null,
    uncheckedLegendItems: [],
    className: null,
    markClassName: null,
    getColor: getItemColor,
    minHeight: 0,
    maxHeight: getLegendRowsHeight(3),
    rowGap: LEGEND_ROW_GAP,
    contentRef: null,
  };

  onClick = (e) => {
    const target = this.getTarget(e);
    target.classList.toggle(cx('unchecked'));
    this.props.onClick(target.getAttribute('data-id'));
  };

  onMouseOver = (e) => {
    const target = this.getTarget(e);
    this.props.onMouseOver(target.getAttribute('data-id'));
  };

  getElements = () => {
    const {
      intl: { formatMessage },
      defectTypes,
      items,
      uncheckedLegendItems,
      disabled,
      clickable,
      noTotal,
      onMouseOut,
      colors,
      getColor,
      markClassName,
    } = this.props;

    return items.map((name) => {
      const nameConfig = getItemNameConfig(name);
      const isItemConfig = Object.keys(nameConfig).length > 0;

      return (
        <span
          key={name}
          data-id={name}
          className={cx('legend-item', {
            disabled,
            unchecked: uncheckedLegendItems.indexOf(name) !== -1,
          })}
          onClick={disabled || !clickable ? null : this.onClick}
          onMouseOver={disabled ? null : this.onMouseOver}
          onMouseOut={disabled ? null : onMouseOut}
        >
          <span
            className={cx('color-mark', markClassName)}
            style={{
              backgroundColor: isItemConfig ? getColor(name, this.props.defectTypes) : colors[name],
            }}
          />
          <LegendItemName
            className={cx('item-name')}
            name={
              isItemConfig
                ? getItemName({ itemName: name, defectTypes, noTotal, formatMessage })
                : formatMessage(messages[name])
            }
          />
        </span>
      );
    });
  };

  getTarget = ({ target }) => (target.getAttribute('data-id') ? target : target.parentElement);

  render() {
    const { customBlock, className, minHeight, maxHeight, rowGap, contentRef } = this.props;

    return (
      <div className={cx('legend-container', className || 'legend')}>
        <ScrollWrapper
          autoHeight
          autoHeightMin={minHeight}
          autoHeightMax={maxHeight}
          hideTracksWhenNotNeeded
          updateOnResize
        >
          <div ref={contentRef} className={cx('content-wrapper')} style={{ rowGap }}>
            {customBlock ? (
              <div className={cx('with-custom-block')}>
                {customBlock}
                <div className={cx('legend-elements')}>{this.getElements()}</div>
              </div>
            ) : (
              this.getElements()
            )}
          </div>
        </ScrollWrapper>
      </div>
    );
  }
}
