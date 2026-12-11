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
import { func, string, number, array, object, oneOfType, bool, oneOf } from 'prop-types';
import classNames from 'classnames/bind';
import { injectIntl } from 'react-intl';
import Parser from 'html-react-parser';
import ExternalLinkIcon from 'common/img/open-in-rounded-inline.svg';
import { AbsRelTime } from 'components/main/absRelTime';
import { PTTest } from '../../pTypes';
import { TABLE_SIZE } from '../constants';
import { Count } from '../count';
import { TestName } from '../testName';
import styles from './testsTableRow.scss';

const cx = classNames.bind(styles);

@injectIntl
export class TestsTableRow extends Component {
  static propTypes = {
    intl: object.isRequired,
    data: PTTest.isRequired,
    name: string.isRequired,
    time: oneOfType([number, array]).isRequired,
    count: number,
    matrixData: array,
    matrixComponent: func,
    status: array,
    duration: number,
    getMatrixTooltip: func,
    onItemClick: func,
    opensLinkInNewTab: bool,
    passFullRowOnItemClick: bool,
    size: oneOf(Object.values(TABLE_SIZE)),
  };

  static defaultProps = {
    count: null,
    matrixData: null,
    matrixComponent: null,
    status: null,
    duration: null,
    getMatrixTooltip: null,
    onItemClick: null,
    opensLinkInNewTab: false,
    passFullRowOnItemClick: false,
    size: TABLE_SIZE.DEFAULT,
  };

  itemClickHandler = () => {
    const { onItemClick, data, passFullRowOnItemClick } = this.props;

    if (onItemClick) {
      if (passFullRowOnItemClick) {
        onItemClick(data);
      } else {
        onItemClick(data.id || data.uniqueId);
      }
    }
  };

  render() {
    const {
      data,
      name,
      time,
      count,
      matrixData,
      matrixComponent: Matrix,
      status,
      duration,
      getMatrixTooltip,
      opensLinkInNewTab,
      size,
      intl: { formatMessage },
    } = this.props;
    const { total, uniqueId } = data;
    const percentage = count !== null ? ((count / total) * 100).toFixed(2) : null;
    const matrixTooltip = getMatrixTooltip?.(count, total, formatMessage);

    return (
      <div className={cx('row', { [size]: size !== TABLE_SIZE.DEFAULT })}>
        <div className={cx('col', 'col-name')} onClick={this.itemClickHandler}>
          <span className={cx('test-name-wrapper')}>
            <TestName name={name} />
            {opensLinkInNewTab && <i className={cx('external-icon')}>{Parser(ExternalLinkIcon)}</i>}
          </span>
        </div>
        {Matrix && count && (
          <div className={cx('col', 'col-count')} title={matrixTooltip}>
            <Matrix tests={matrixData} id={uniqueId} />
            <Count count={count} total={total} />
          </div>
        )}
        {percentage && <div className={cx('col', 'col-percents')}>{percentage}%</div>}
        {status && (
          <div className={cx('col', 'col-status')}>
            <span className={cx('status-dot', status)} />
            {status}
          </div>
        )}
        {duration && <div className={cx('col', 'col-duration')}>{duration}</div>}
        {size !== TABLE_SIZE.NARROW && (
          <div className={cx('col', 'col-date')}>
            <AbsRelTime
              startTime={Array.isArray(time) ? time[time.length - 1] : time}
              customClass={cx('date')}
            />
          </div>
        )}
      </div>
    );
  }
}
