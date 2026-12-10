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

import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { ROW_KIND } from './buildLogRows';
import { LogRow } from './logRows';

// the cell itself is a <td> that needs a table row around it; only its colSpan matters here
jest.mock('components/main/grid/gridBody/nestedGridRow/nestedGridRow', () => ({
  ...jest.requireActual('components/main/grid/gridBody/nestedGridRow/nestedGridRow'),
  // eslint-disable-next-line react/prop-types
  RowMore: ({ colSpan, children }) => <span data-col-span={colSpan}>{children}</span>,
}));

const column = (id) => ({ id, component: () => null });

const renderLoadRow = (kind, rowProps) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <LogRow
        row={{ key: 'more', kind, item: {}, level: 0, stepId: 1, loading: false }}
        rowProps={rowProps}
        stepHeader={() => null}
        onToggleStep={() => {}}
        onLoadMore={() => {}}
        onLoadCurrentStep={() => {}}
      />
    </IntlProvider>,
  );

describe('LogRow load rows', () => {
  test.each([ROW_KIND.LOAD_PREVIOUS, ROW_KIND.LOAD_NEXT])(
    'the %s cell spans exactly the grid columns',
    (kind) => {
      const columns = ['message', 'attachment', 'time'].map(column);

      expect(
        renderLoadRow(kind, { columns }).find('span[data-col-span]').prop('data-col-span'),
      ).toBe(3);
      expect(
        renderLoadRow(kind, { columns: [...columns, column('status')] })
          .find('span[data-col-span]')
          .prop('data-col-span'),
      ).toBe(4);
    },
  );
});
