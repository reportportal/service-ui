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

import { WithAsyncLoading as InputsWithAsyncLoading } from 'components/inputs/autocompletes/withAsyncLoading';
import { WithAsyncLoading } from './withAsyncLoading';

// One pending request per call: the test settles them in any order.
const mockRequests = [];
// Whether cancelling a request rejects it, as the real fetch does. Off, a cancelled request can
// still answer, like a response that was already on its way.
const mockCancel = { rejects: true };

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  // the search runs at once instead of after the debounce delay
  debounce:
    (fn) =>
    (...args) => {
      fn(...args);
      return () => {};
    },
  fetch: (uri, { abort }) =>
    new Promise((resolve, reject) => {
      const request = {
        uri,
        resolve,
        cancel: jest.fn(() => {
          if (mockCancel.rejects) {
            reject(new Error('REQUEST_CANCELED'));
          }
        }),
      };
      mockRequests.push(request);
      abort(request.cancel);
    }),
}));

// Both wrappers share LatestRequest, so both must keep only the latest search response.
describe.each([
  ['componentLibrary', WithAsyncLoading],
  ['components/inputs', InputsWithAsyncLoading],
])('WithAsyncLoading from %s', (_, withAsyncLoading) => {
  let root;
  let autocomplete;

  const Autocomplete = withAsyncLoading(({ options }) => (
    <ul>
      {options.map((option) => (
        <li key={option}>{option}</li>
      ))}
    </ul>
  ));
  const shownOptions = () => Array.from(document.querySelectorAll('li'), (li) => li.textContent);
  const search = async (value) => {
    await act(async () => {
      autocomplete.loadOptions(value);
      await Promise.resolve();
    });
  };
  const respond = async (index, options) => {
    await act(async () => {
      mockRequests[index].resolve(options);
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    mockRequests.length = 0;
    mockCancel.rejects = true;
    document.body.innerHTML = '<div id="root"></div>';
    root = createRoot(document.getElementById('root'));
    act(() => {
      root.render(
        <Autocomplete
          ref={(instance) => {
            autocomplete = instance;
          }}
          getURI={(value) => `/search?q=${value}`}
        />,
      );
    });
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('a newer search cancels the previous one and keeps only the latest response', async () => {
    await search('');
    await search('ab');
    await search('abc');

    // the cancelled first request must not have cleared the handle of the "ab" request
    expect(mockRequests[1].cancel).toHaveBeenCalled();

    await respond(2, ['abc']);
    await respond(1, ['ab']);

    expect(shownOptions()).toEqual(['abc']);
  });

  test('an older response that arrives after the latest one does not replace it', async () => {
    mockCancel.rejects = false;
    await search('ab');
    await search('abc');

    await respond(1, ['abc']);
    await respond(0, ['ab']);

    expect(shownOptions()).toEqual(['abc']);
  });
});
