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
import { all } from 'redux-saga/effects';
import { fetch } from 'common/utils';
import { fetchSagas } from 'controllers/fetch/sagas';
import { PROJECT_MILESTONES_PAGE } from 'controllers/pages/constants';
import { getMilestones, milestoneSagas } from './sagas';
import { getMilestonesAction } from './actionCreators';
import { GET_MILESTONES } from './constants';
import { milestonesSearchQuerySelector } from './selectors';

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: jest.fn(),
}));

const fetchMock = fetch as unknown as jest.Mock;

interface AnyAction {
  type: string;
  payload?: unknown;
}

type Listener = (action: AnyAction) => void;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

const runGetMilestones = async (payload?: { offset: number; limit: number }) => {
  await runSaga(
    {
      dispatch: () => undefined,
      getState: () => ({ project: { info: { projectKey: 'proj' } } }),
    },
    getMilestones,
    getMilestonesAction(payload),
  ).done;

  const [[url]] = fetchMock.mock.calls as [[string]];

  return url;
};

describe('getMilestones', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ content: [], page: { totalElements: 0 } });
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

describe('milestoneSagas', () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  test('a failed milestones load shows only the milestones notification', async () => {
    fetchMock.mockRejectedValue(new Error('Network Error'));
    const dispatched: AnyAction[] = [];
    let listeners: Listener[] = [];
    const io = {
      dispatch: (action: AnyAction) => {
        dispatched.push(action);
        listeners.forEach((listener) => listener(action));
      },
      getState: () => ({ project: { info: { projectKey: 'demo' } } }),
      subscribe: (listener: Listener) => {
        listeners.push(listener);
        return () => {
          listeners = listeners.filter((item) => item !== listener);
        };
      },
    };
    // the generic fetch error handler runs too: it is the one that would add a second toast
    const task = runSaga(io, function* root() {
      yield all([milestoneSagas(), fetchSagas()]);
    });

    io.dispatch(getMilestonesAction());
    await flush();
    task.cancel();

    // showDefaultErrorNotification is the generic "...connecting to server" toast
    const notifications = dispatched.filter(({ type }) =>
      ['showNotification', 'showDefaultErrorNotification'].includes(type),
    );
    expect(notifications).toHaveLength(1);
    expect(notifications[0].payload).toMatchObject({ messageId: 'milestoneLoadingFailed' });
  });
});

const runGetMilestonesOnPage = async (location: {
  type: string;
  query?: Record<string, string>;
}) => {
  await runSaga(
    {
      dispatch: () => undefined,
      getState: () => ({ project: { info: { projectKey: 'proj' } }, location }),
    },
    getMilestones,
    { type: GET_MILESTONES, payload: { offset: 20, limit: 20 } },
  ).done;

  const [[url]] = fetchMock.mock.calls as [[string]];

  return url;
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

describe('getMilestones with a Milestones page search', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockResolvedValue({ content: [], page: { totalElements: 0 } });
  });

  it('sends the name-or-test-plan-name filter when the page has a search', async () => {
    const url = await runGetMilestonesOnPage({
      type: PROJECT_MILESTONES_PAGE,
      query: { searchQuery: 'smoke' },
    });

    expect(url).toContain('/tms/milestone?');
    expect(url).toContain('filter.cnt.nameOrTestPlanName=smoke');
    expect(url).toContain('offset=20');
    expect(url).toContain('limit=20');
    expect(url).toContain('sort=completed%2Casc&sort=startDate%2Cdesc');
  });

  it('sends no filter without a search', async () => {
    const url = await runGetMilestonesOnPage({ type: PROJECT_MILESTONES_PAGE, query: {} });

    expect(url).not.toContain('filter.');
  });
});
