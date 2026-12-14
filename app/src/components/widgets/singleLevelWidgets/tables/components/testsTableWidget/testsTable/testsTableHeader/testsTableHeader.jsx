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

import * as React from 'react';
import classNames from 'classnames/bind';
import { oneOf } from 'prop-types';
import { PTColumns } from '../../pTypes';
import { TABLE_SIZE } from '../constants';
import styles from './testsTableHeader.scss';

const cx = classNames.bind(styles);

function TestsTableHeader({ columns, size }) {
  const { name, count, percents, date, status, duration } = columns;
  const getLabel = (column) =>
    size === TABLE_SIZE.DEFAULT ? column.header : column.headerShort || column.header;

  return (
    <div className={cx('tests-table-header', { [size]: size !== TABLE_SIZE.DEFAULT })}>
      <div className={cx('col', 'col-name')}>{name.header}</div>
      {count && <div className={cx('col', 'col-count')}>{getLabel(count)}</div>}
      {percents && <div className={cx('col', 'col-percents')}>{getLabel(percents)}</div>}
      {status && <div className={cx('col', 'col-status')}>{getLabel(status)}</div>}
      {duration && <div className={cx('col', 'col-duration')}>{getLabel(duration)}</div>}
      {size !== TABLE_SIZE.NARROW && <div className={cx('col', 'col-date')}>{date.header}</div>}
    </div>
  );
}

TestsTableHeader.propTypes = {
  columns: PTColumns.isRequired,
  size: oneOf(Object.values(TABLE_SIZE)),
};

TestsTableHeader.defaultProps = {
  size: TABLE_SIZE.DEFAULT,
};

export { TestsTableHeader };
