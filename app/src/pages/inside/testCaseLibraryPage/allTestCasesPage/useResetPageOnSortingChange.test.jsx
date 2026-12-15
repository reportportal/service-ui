/*
 * Copyright 2025 EPAM Systems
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

import PropTypes from 'prop-types';
import { mount } from 'enzyme';
import { SORTING_ASC, SORTING_DESC } from 'controllers/sorting/constants';
import { TEST_CASE_SORTING_FIELDS } from 'controllers/testCase/sorting';
import { useResetPageOnSortingChange } from './useResetPageOnSortingChange';

const HookHost = ({ sorting, offset, resetToFirstPage }) => {
  useResetPageOnSortingChange(sorting, offset, resetToFirstPage);

  return null;
};
HookHost.propTypes = {
  sorting: PropTypes.shape({ field: PropTypes.string, direction: PropTypes.string }).isRequired,
  offset: PropTypes.number.isRequired,
  resetToFirstPage: PropTypes.func.isRequired,
};

const byCreationDate = {
  field: TEST_CASE_SORTING_FIELDS.CREATED_AT,
  direction: SORTING_DESC,
};
const byName = { field: TEST_CASE_SORTING_FIELDS.NAME, direction: SORTING_ASC };

describe('useResetPageOnSortingChange', () => {
  test('goes to the first page when the sorting changes on a later page', () => {
    const resetToFirstPage = jest.fn();
    const wrapper = mount(
      <HookHost sorting={byCreationDate} offset={50} resetToFirstPage={resetToFirstPage} />,
    );

    wrapper.setProps({ sorting: byName });

    expect(resetToFirstPage).toHaveBeenCalledTimes(1);
  });

  test('keeps the page when the sorting stays the same', () => {
    const resetToFirstPage = jest.fn();
    const wrapper = mount(
      <HookHost sorting={byCreationDate} offset={50} resetToFirstPage={resetToFirstPage} />,
    );

    wrapper.setProps({ sorting: { ...byCreationDate } });
    wrapper.setProps({ offset: 100 });

    expect(resetToFirstPage).not.toHaveBeenCalled();
  });

  test('does nothing on the first page', () => {
    const resetToFirstPage = jest.fn();
    const wrapper = mount(
      <HookHost sorting={byCreationDate} offset={0} resetToFirstPage={resetToFirstPage} />,
    );

    wrapper.setProps({ sorting: byName });

    expect(resetToFirstPage).not.toHaveBeenCalled();
  });

  test('does not reset on mount', () => {
    const resetToFirstPage = jest.fn();
    mount(<HookHost sorting={byName} offset={50} resetToFirstPage={resetToFirstPage} />);

    expect(resetToFirstPage).not.toHaveBeenCalled();
  });
});
