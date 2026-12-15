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

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

import { useLinkedLaunchesAvailability } from './useLinkedLaunchesAvailability';

const mockFetch = jest.fn();

jest.mock('react-redux', () => ({ useSelector: () => 'project_key' }));

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('useLinkedLaunchesAvailability', () => {
  test('does not count the Quick launch of the Test Plan as a linked launch', async () => {
    mockFetch.mockResolvedValue({ page: { totalElements: 0 } });
    let result: ReturnType<typeof useLinkedLaunchesAvailability> | undefined;
    const Probe = () => {
      // eslint-disable-next-line react-hooks/globals
      result = useLinkedLaunchesAvailability(5);
      return null;
    };
    const root = createRoot(document.createElement('div'));

    await act(async () => {
      root.render(createElement(Probe));
      await Promise.resolve();
    });

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining('filter.eq.testPlanId=5&filter.eq.quickLaunch=false'),
    );
    expect(result).toEqual({ isChecking: false, hasLinkedLaunches: false });
    act(() => root.unmount());
  });
});
