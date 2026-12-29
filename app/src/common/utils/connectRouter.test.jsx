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
import { mount } from 'enzyme';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { connectRouter } from './connectRouter';

const NAMESPACE = 'launch';
const createLocation = (launchParams) => ({
  type: 'PAGE',
  payload: {},
  query: { launchParams },
});
const reducer = (state, { type, payload }) => {
  switch (type) {
    case 'unrelated':
      return { ...state, unrelated: payload };
    case 'navigate':
      return { ...state, location: createLocation(payload) };
    default:
      return state;
  }
};

describe('connectRouter', () => {
  const setup = (options = { namespace: NAMESPACE }) => {
    const store = createStore(reducer, { location: createLocation('page=1&size=20') });
    const dispatch = jest.spyOn(store, 'dispatch');
    const Page = jest.fn(() => null);
    const ConnectedPage = connectRouter(
      ({ page, ...filters }) => ({ page, filters }),
      { changePage: (page) => ({ page }) },
      options,
    )(Page);
    mount(
      <Provider store={store}>
        <ConnectedPage />
      </Provider>,
    );
    const getProps = () => Page.mock.calls[Page.mock.calls.length - 1][0];

    return { dispatch, Page, getProps };
  };

  test('does not re-render the component on a store change that is not a navigation', () => {
    const { dispatch, Page } = setup();
    Page.mockClear();

    act(() => {
      dispatch({ type: 'unrelated', payload: 1 });
      dispatch({ type: 'unrelated', payload: 2 });
    });

    expect(Page).not.toHaveBeenCalled();
  });

  test('passes the params of the new location', () => {
    const { dispatch, getProps } = setup();
    expect(getProps()).toMatchObject({ page: '1', filters: { size: '20' } });

    act(() => {
      dispatch({ type: 'navigate', payload: 'page=2&size=50' });
    });

    expect(getProps()).toMatchObject({ page: '2', filters: { size: '50' } });
  });

  test('merges the update into the query of the current location', () => {
    const { dispatch, getProps } = setup();
    act(() => {
      dispatch({ type: 'navigate', payload: 'page=2&size=50' });
    });
    dispatch.mockClear();

    act(() => {
      getProps().changePage(3);
    });

    expect(dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ payload: { launchParams: 'page=3&size=50' } }),
    );
  });

  test('reads the params of the namespace given by the selector', () => {
    const { getProps } = setup({ namespaceSelector: () => NAMESPACE });

    expect(getProps().page).toBe('1');
  });
});
