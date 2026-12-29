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
import { Provider } from 'react-redux';
import { IntlProvider } from 'react-intl';
import { createStore } from 'redux';
import { GridRow } from 'components/main/grid/gridBody/gridRow';
import { LogsGrid } from './logsGrid';

jest.mock('components/main/grid/gridBody/gridRow', () => ({ GridRow: jest.fn(() => null) }));
jest.mock('controllers/user', () => ({
  ...jest.requireActual('controllers/user'),
  noLogsCollapsingSelector: () => false,
  logsSizeSelector: () => 'medium',
  logsColorizedBackgroundSelector: () => false,
}));
const mockLogTypes = [];
jest.mock('controllers/project', () => ({
  ...jest.requireActual('controllers/project'),
  logTypesSelector: () => mockLogTypes,
}));

const store = createStore(() => ({ log: {} }));
const FIRST_LOG = { id: 1, message: 'first' };
const SECOND_LOG = { id: 2, message: 'second' };
const LOGS = [FIRST_LOG];
const ignoreIntlError = () => {};

const Page = (props) => (
  <Provider store={store}>
    <IntlProvider locale="en" onError={ignoreIntlError}>
      <LogsGrid logItems={LOGS} markdownMode {...props} />
    </IntlProvider>
  </Provider>
);

const getRenderedRowIds = () => GridRow.mock.calls.map(([{ value }]) => value.id);

describe('LogsGrid rows', () => {
  const setup = () => {
    const wrapper = mount(<Page />);
    GridRow.mockClear();
    return wrapper;
  };

  test('are not rendered again when the grid is rendered with the same view settings', () => {
    const wrapper = setup();

    wrapper.setProps({ loading: true, loadingDirection: 'NEXT' });
    wrapper.setProps({ loading: false, loadingDirection: null, sortingDirection: 'ASC' });

    expect(GridRow).not.toHaveBeenCalled();
  });

  test('are rendered only for the new logs when the next page is loaded', () => {
    const wrapper = setup();

    wrapper.setProps({ logItems: [FIRST_LOG, SECOND_LOG] });

    expect(getRenderedRowIds()).toEqual([SECOND_LOG.id]);
  });

  test('are rendered again when the view mode or the highlighted row changes', () => {
    const wrapper = setup();

    wrapper.setProps({ markdownMode: false });
    expect(getRenderedRowIds()).toEqual([FIRST_LOG.id]);

    wrapper.setProps({
      rowHighlightingConfig: { highlightedRowId: FIRST_LOG.id, isGridRowHighlighted: true },
    });
    expect(getRenderedRowIds()).toEqual([FIRST_LOG.id, FIRST_LOG.id]);
  });
});
