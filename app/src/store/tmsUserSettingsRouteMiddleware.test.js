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

import { LAUNCHES_PAGE, TEST_CASE_LIBRARY_PAGE } from 'controllers/pages';
import { getPendingTmsUserSettingsSync } from 'controllers/tmsUserSettings/sagas';
import { tmsUserSettingsRouteMiddleware } from './tmsUserSettingsRouteMiddleware';

jest.mock('controllers/tmsUserSettings/sagas', () => ({
  getPendingTmsUserSettingsSync: jest.fn(),
}));

// the page components are not needed here
jest.mock('routes/constants', () => ({ pageRendering: {} }));

const ACTIVE_PROJECT = { organizationSlug: 'org', projectSlug: 'project' };
const TMS_PAGE_ACTION = { type: TEST_CASE_LIBRARY_PAGE, payload: ACTIVE_PROJECT };
const LAUNCHES_PAGE_ACTION = { type: LAUNCHES_PAGE, payload: ACTIVE_PROJECT };

describe('tmsUserSettingsRouteMiddleware', () => {
  let finishSync;

  beforeEach(() => {
    const sync = new Promise((resolve) => {
      finishSync = async () => {
        getPendingTmsUserSettingsSync.mockReturnValue(null);
        resolve();
        await sync;
      };
    });
    getPendingTmsUserSettingsSync.mockReturnValue(sync);
  });

  const setup = () => {
    const next = jest.fn();
    let handle = null;
    const store = {
      getState: () => ({ user: { activeProject: ACTIVE_PROJECT } }),
      dispatch: (action) => handle(action),
    };
    handle = tmsUserSettingsRouteMiddleware(store)(next);
    return { dispatch: store.dispatch, next };
  };

  test('opens a TMS page only after its settings are loaded', async () => {
    const { dispatch, next } = setup();

    dispatch(TMS_PAGE_ACTION);
    expect(next).not.toHaveBeenCalled();

    await finishSync();
    expect(next.mock.calls).toEqual([[TMS_PAGE_ACTION]]);
  });

  test('does not hold the other pages', () => {
    const { dispatch, next } = setup();

    dispatch(LAUNCHES_PAGE_ACTION);

    expect(next).toHaveBeenCalledWith(LAUNCHES_PAGE_ACTION);
  });

  test('drops the held page when the user moves on', async () => {
    const { dispatch, next } = setup();

    dispatch(TMS_PAGE_ACTION);
    dispatch(LAUNCHES_PAGE_ACTION);
    await finishSync();

    expect(next.mock.calls).toEqual([[LAUNCHES_PAGE_ACTION]]);
  });

  test('does not hold a page of another project, which loads its own settings', () => {
    const { dispatch, next } = setup();
    const action = { ...TMS_PAGE_ACTION, payload: { ...ACTIVE_PROJECT, projectSlug: 'another' } };

    dispatch(action);

    expect(next).toHaveBeenCalledWith(action);
  });
});
