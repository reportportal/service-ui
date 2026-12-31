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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import { mount } from 'enzyme';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { getStorageItem, setStorageItem } from 'common/utils/storageUtils';
import { ACTIVITY_TIMESTAMP } from 'controllers/user/constants';
import { LOGOUT } from 'controllers/auth/constants';
import { Layout } from './layout';

const mockSessionExpirationTime = 60000;
jest.mock('controllers/appInfo', () => ({
  ...jest.requireActual('controllers/appInfo'),
  sessionExpirationTimeSelector: () => mockSessionExpirationTime,
}));

const START_TIME = 1000000;

describe('Layout activity tracking', () => {
  let wrapper;
  let dispatch;
  let now;

  const moveMouseAt = (time) => {
    now.mockReturnValue(START_TIME + time);
    window.dispatchEvent(new Event('mousemove'));
  };

  beforeEach(() => {
    localStorage.clear();
    now = jest.spyOn(Date, 'now').mockReturnValue(START_TIME);
    const store = createStore(() => ({}));
    dispatch = jest.spyOn(store, 'dispatch');
    wrapper = mount(
      <Provider store={store}>
        <Layout rawContent>content</Layout>
      </Provider>,
    );
  });

  afterEach(() => {
    wrapper.unmount();
    now.mockRestore();
  });

  test('saves the activity time not more than once in 5 seconds', () => {
    moveMouseAt(0);
    moveMouseAt(100);
    moveMouseAt(4999);
    expect(getStorageItem(ACTIVITY_TIMESTAMP)).toBe(START_TIME);

    moveMouseAt(5000);
    expect(getStorageItem(ACTIVITY_TIMESTAMP)).toBe(START_TIME + 5000);
  });

  test('logs out on the first activity after the session has expired', () => {
    moveMouseAt(0);
    moveMouseAt(mockSessionExpirationTime);

    expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: LOGOUT }));
  });

  test('takes the activity in another tab into account', () => {
    moveMouseAt(0);
    setStorageItem(ACTIVITY_TIMESTAMP, START_TIME + mockSessionExpirationTime - 1);
    moveMouseAt(mockSessionExpirationTime);

    expect(dispatch).not.toHaveBeenCalled();
  });
});
