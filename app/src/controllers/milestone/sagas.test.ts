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

import { runSaga } from 'redux-saga';

import { getMilestonesAction } from './actionCreators';
import { getMilestones } from './sagas';

const mockFetch = jest.fn();

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (...args: unknown[]) => mockFetch(...args) as unknown,
}));

const runGetMilestones = async (payload?: { offset: number; limit: number }) => {
  await runSaga(
    {
      dispatch: () => undefined,
      getState: () => ({ project: { info: { projectKey: 'proj' } } }),
    },
    getMilestones,
    getMilestonesAction(payload),
  ).done;

  const [[url]] = mockFetch.mock.calls as [[string]];

  return url;
};

describe('getMilestones', () => {
  beforeEach(() => {
    mockFetch.mockReset();
    mockFetch.mockResolvedValue({ content: [], page: { totalElements: 0 } });
  });

  it('requests unfinished Milestones first, then by start date, as repeated sort params', async () => {
    const url = await runGetMilestones({ offset: 40, limit: 20 });

    expect(url).toContain('/tms/milestone?');
    expect(url).toContain('limit=20&offset=40&sort=completed%2Casc&sort=startDate%2Cdesc');
  });

  it('uses the default page when the action has no payload', async () => {
    const url = await runGetMilestones();

    expect(url).toContain('limit=20&offset=0&sort=completed%2Casc&sort=startDate%2Cdesc');
  });
});
