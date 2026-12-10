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

import { addStorageItemUpdateListener, setStorageItem, updateStorageItem } from './storageUtils';

describe('storageUtils', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('updateStorageItem merges the value and notifies listeners until they are removed', () => {
    const listener = jest.fn();
    const removeListener = addStorageItemUpdateListener(listener);

    setStorageItem('1_settings', { a: 1 });
    expect(listener).not.toHaveBeenCalled();

    updateStorageItem('1_settings', { b: 2 });
    expect(JSON.parse(localStorage.getItem('1_settings'))).toEqual({ a: 1, b: 2 });
    expect(listener).toHaveBeenCalledWith('1_settings', { b: 2 }, { a: 1 });

    removeListener();
    updateStorageItem('1_settings', { c: 3 });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('a listener that throws does not keep the update from the other listeners', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const failing = jest.fn(() => {
      throw new Error('listener failed');
    });
    const listener = jest.fn();
    const removeFailing = addStorageItemUpdateListener(failing);
    const removeListener = addStorageItemUpdateListener(listener);

    updateStorageItem('1_settings', { b: 2 });

    expect(listener).toHaveBeenCalledWith('1_settings', { b: 2 }, {});
    expect(JSON.parse(localStorage.getItem('1_settings'))).toEqual({ b: 2 });
    expect(consoleError).toHaveBeenCalledTimes(1);

    removeFailing();
    removeListener();
    consoleError.mockRestore();
  });
});
