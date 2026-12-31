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

import { runWhenPageVisible } from './runWhenPageVisible';

describe('runWhenPageVisible', () => {
  const setPageHidden = (isHidden) => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  afterEach(() => {
    delete document.hidden;
  });

  test('runs the callback at once on a visible page', () => {
    const callback = jest.fn();

    runWhenPageVisible(callback);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('waits until the hidden page is visible and runs the callback once', () => {
    const callback = jest.fn();
    setPageHidden(true);
    runWhenPageVisible(callback);
    expect(callback).not.toHaveBeenCalled();

    setPageHidden(false);
    setPageHidden(true);
    setPageHidden(false);

    expect(callback).toHaveBeenCalledTimes(1);
  });

  test('does not run a cancelled callback', () => {
    const callback = jest.fn();
    setPageHidden(true);
    const cancel = runWhenPageVisible(callback);

    cancel();
    setPageHidden(false);

    expect(callback).not.toHaveBeenCalled();
  });
});
