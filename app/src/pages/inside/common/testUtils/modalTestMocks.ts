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

// Shared jest.mock factories for the tests of the modals that load data. The `mock` prefix lets
// jest.mock factories reference them.

type FetchMock = (...args: [string, { data?: unknown }?]) => Promise<unknown>;

// `common/utils` with `fetch` replaced by a mock. The mock is read on each call: jest.mock factories
// run before the test file defines its variables.
export const mockCommonUtilsFetch = (getFetchMock: () => FetchMock) => ({
  ...jest.requireActual<object>('common/utils'),
  fetch: (...args: Parameters<FetchMock>) => getFetchMock()(...args),
});

// `common/hooks` of the submit hooks: no spinner delay, no query parameters.
export const mockSubmitHooks = () => ({
  useDebouncedSpinner: () => ({ isLoading: false, showSpinner: jest.fn(), hideSpinner: jest.fn() }),
  useQueryParams: () => ({}),
});
