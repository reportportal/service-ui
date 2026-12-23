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

import { act } from 'react';
import { createRoot } from 'react-dom/client';

import { SEARCH_DELAY } from 'common/constants/delayTime';

import { withFilter } from './withFilter';

jest.mock('common/utils', () => ({
  connectRouter: () => (Component) => Component,
  debounce: jest.requireActual('common/utils/debounce').debounce,
}));

describe('controllers/filter/withFilter', () => {
  let root;
  let isMounted;
  let handleFilterChange;
  let updateFilter;

  const Wrapped = withFilter()(({ onFilterChange }) => {
    handleFilterChange = onFilterChange;
    return null;
  });

  beforeEach(() => {
    jest.useFakeTimers();
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    updateFilter = jest.fn();
    document.body.innerHTML = '<div id="root"></div>';
    root = createRoot(document.getElementById('root'));
    isMounted = true;
    act(() => {
      root.render(<Wrapped filter="" updateFilter={updateFilter} />);
    });
  });

  afterEach(() => {
    if (isMounted) {
      act(() => root.unmount());
    }
    jest.useRealTimers();
  });

  test('calls updateFilter once after the delay with the latest value', () => {
    act(() => handleFilterChange('a'));
    act(() => handleFilterChange('ab'));

    act(() => jest.advanceTimersByTime(SEARCH_DELAY - 1));
    expect(updateFilter).not.toHaveBeenCalled();

    act(() => jest.advanceTimersByTime(1));
    expect(updateFilter).toHaveBeenCalledTimes(1);
    expect(updateFilter).toHaveBeenCalledWith('ab');
  });

  test('passes undefined for an empty value', () => {
    act(() => handleFilterChange(''));

    act(() => jest.advanceTimersByTime(SEARCH_DELAY));
    expect(updateFilter).toHaveBeenCalledWith(undefined);
  });

  test('cancels the pending update on unmount', () => {
    act(() => handleFilterChange('ab'));
    act(() => root.unmount());
    isMounted = false;

    act(() => jest.advanceTimersByTime(SEARCH_DELAY));
    expect(updateFilter).not.toHaveBeenCalled();
  });
});
