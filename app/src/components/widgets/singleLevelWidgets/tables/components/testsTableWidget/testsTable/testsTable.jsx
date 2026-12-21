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
import { func, bool } from 'prop-types';
import { ScrollWrapper } from 'components/main/scrollWrapper';
import { TestsTableHeader } from './testsTableHeader';
import { TestsTableBody } from './testsTableBody';
import { TABLE_SIZE, getTableSize } from './constants';
import { PTTests, PTColumns } from '../pTypes';
import styles from './testsTable.scss';

const cx = classNames.bind(styles);

export const TestsTable = ({
  tests,
  columns,
  getMatrixTooltip,
  onItemClick,
  opensLinkInNewTab,
  passFullRowOnItemClick,
}) => {
  const tableRef = React.useRef(null);
  const [size, setSize] = React.useState(TABLE_SIZE.DEFAULT);

  React.useEffect(() => {
    const tableNode = tableRef.current;

    if (!tableNode || typeof ResizeObserver === 'undefined') {
      return undefined;
    }

    const updateSize = () => setSize(getTableSize(tableNode.offsetWidth));

    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(tableNode);

    return () => resizeObserver.disconnect();
  }, []);

  return (
    <div className={cx('tests-table')} ref={tableRef}>
      <ScrollWrapper hideTracksWhenNotNeeded updateOnResize>
        <TestsTableHeader columns={columns} size={size} />
        <TestsTableBody
          columns={columns}
          tests={tests}
          getMatrixTooltip={getMatrixTooltip}
          onItemClick={onItemClick}
          opensLinkInNewTab={opensLinkInNewTab}
          passFullRowOnItemClick={passFullRowOnItemClick}
          size={size}
        />
      </ScrollWrapper>
    </div>
  );
};

TestsTable.propTypes = {
  tests: PTTests.isRequired,
  columns: PTColumns.isRequired,
  getMatrixTooltip: func,
  onItemClick: func,
  opensLinkInNewTab: bool,
  passFullRowOnItemClick: bool,
};

TestsTable.defaultProps = {
  getMatrixTooltip: null,
  onItemClick: null,
  opensLinkInNewTab: false,
  passFullRowOnItemClick: false,
};
