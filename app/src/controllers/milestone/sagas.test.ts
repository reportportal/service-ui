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

import { fetch } from 'common/utils';
import { PROJECT_MILESTONES_PAGE } from 'controllers/pages/constants';

import { GET_MILESTONES } from './constants';
import { getMilestones } from './sagas';
import { milestonesSearchQuerySelector } from './selectors';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('controllers/project', () => ({
  projectKeySelector: () => 'it2_project',
}));

const fetchMock = fetch as unknown as jest.Mock<Promise<unknown>, [string, unknown?]>;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const runGetMilestones = async (location: { type: string; query?: Record<string, string> }) => {
  const io = {
    dispatch: () => {},
    getState: () => ({ location }),
    subscribe: () => () => {},
  };

  runSaga(io, getMilestones, { type: GET_MILESTONES, payload: { offset: 20, limit: 20 } });
  await flush();

  return fetchMock.mock.calls[0]?.[0];
};

describe('milestonesSearchQuerySelector', () => {
  it('returns the trimmed search of the Milestones page', () => {
    expect(
      milestonesSearchQuerySelector({
        location: { type: PROJECT_MILESTONES_PAGE, query: { searchQuery: '  smoke ' } },
      }),
    ).toBe('smoke');
  });

  it('ignores the search query of other pages', () => {
    expect(
      milestonesSearchQuerySelector({
        location: { type: 'MANUAL_LAUNCHES_PAGE', query: { searchQuery: 'smoke' } },
      }),
    ).toBe('');
  });
});

describe('getMilestones saga', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ content: [], page: {} });
  });

  it('sends the name-or-test-plan-name filter when the page has a search', async () => {
    const url = await runGetMilestones({
      type: PROJECT_MILESTONES_PAGE,
      query: { searchQuery: 'smoke' },
    });

    expect(url).toContain('/tms/milestone?');
    expect(url).toContain('filter.cnt.nameOrTestPlanName=smoke');
    expect(url).toContain('offset=20');
    expect(url).toContain('limit=20');
  });

  it('sends no filter without a search', async () => {
    const url = await runGetMilestones({ type: PROJECT_MILESTONES_PAGE, query: {} });

    expect(url).not.toContain('filter.');
  });
});
