/*
 * Copyright 2019 EPAM Systems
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

import {
  ADD_DASHBOARD_SUCCESS,
  CHANGE_FULL_WIDTH_MODE,
  CHANGE_FULL_SCREEN_MODE,
  CHANGE_VISIBILITY_TYPE,
  DASHBOARDS_GRID_VIEW,
  DASHBOARDS_TABLE_VIEW,
  DECREASE_TOTAL_DASHBOARDS_LOCALLY,
  INCREASE_TOTAL_DASHBOARDS_LOCALLY,
  INITIAL_STATE,
  REMOVE_DASHBOARD_SUCCESS,
  SET_UNFILTERED_TOTAL_DASHBOARDS,
  TOGGLE_FULL_SCREEN_MODE,
  UPDATE_DASHBOARD_LOCKED_SUCCESS,
  UPDATE_DASHBOARD_SUCCESS,
} from './constants';
import { dashboardReducer } from './reducer';

describe('dashboard reducer', () => {
  test('should return initial state', () => {
    expect(dashboardReducer(undefined, {})).toEqual(INITIAL_STATE);
  });

  test('should return old state on unknown action', () => {
    const oldState = INITIAL_STATE;
    expect(dashboardReducer(oldState, { type: 'foo' })).toBe(oldState);
  });

  test('should handle ADD_DASHBOARD_SUCCESS', () => {
    const payload = { id: 1 };
    const oldState = {
      ...INITIAL_STATE,
      dashboards: [{ id: 0 }],
    };
    const newState = dashboardReducer(oldState, {
      type: ADD_DASHBOARD_SUCCESS,
      payload,
    });
    expect(newState).toEqual({
      ...oldState,
      dashboards: [...oldState.dashboards, payload],
      activeDashboardItem: payload,
    });
  });

  test('should handle REMOVE_DASHBOARD_SUCCESS', () => {
    const payload = 1;
    const oldState = {
      ...INITIAL_STATE,
      dashboards: [{ id: 0 }, { id: 1 }],
    };
    const newState = dashboardReducer(oldState, {
      type: REMOVE_DASHBOARD_SUCCESS,
      payload,
    });
    expect(newState).toEqual({
      ...oldState,
      dashboards: [{ id: 0 }],
      activeDashboardItem: {},
    });
  });

  test('should handle UPDATE_DASHBOARD_SUCCESS', () => {
    const payload = { id: 1, foo: 2 };
    const oldState = {
      ...INITIAL_STATE,
      dashboards: [{ id: 0 }, { id: 1 }],
    };
    const newState = dashboardReducer(oldState, {
      type: UPDATE_DASHBOARD_SUCCESS,
      payload,
    });
    expect(newState).toEqual({
      ...oldState,
      dashboards: [{ id: 0 }, payload],
      activeDashboardItem: payload,
    });
  });

  test('should merge the locked state on UPDATE_DASHBOARD_LOCKED_SUCCESS', () => {
    const oldState = {
      ...INITIAL_STATE,
      dashboards: [{ id: 0 }, { id: 1, name: 'foo', locked: false }],
      activeDashboardItem: { id: 1, name: 'foo', locked: false, widgets: [{ widgetId: 5 }] },
    };
    const newState = dashboardReducer(oldState, {
      type: UPDATE_DASHBOARD_LOCKED_SUCCESS,
      payload: { id: 1, locked: true },
    });
    expect(newState).toEqual({
      ...oldState,
      dashboards: [{ id: 0 }, { id: 1, name: 'foo', locked: true }],
      activeDashboardItem: { id: 1, name: 'foo', locked: true, widgets: [{ widgetId: 5 }] },
    });
  });

  test('should keep another active dashboard on UPDATE_DASHBOARD_LOCKED_SUCCESS', () => {
    const oldState = {
      ...INITIAL_STATE,
      dashboards: [{ id: 1, locked: false }, { id: 2 }],
      activeDashboardItem: { id: 2, widgets: [] },
    };
    const newState = dashboardReducer(oldState, {
      type: UPDATE_DASHBOARD_LOCKED_SUCCESS,
      payload: { id: 1, locked: true },
    });
    expect(newState.dashboards).toEqual([{ id: 1, locked: true }, { id: 2 }]);
    expect(newState.activeDashboardItem).toBe(oldState.activeDashboardItem);
  });

  test('should handle CHANGE_VISIBILITY_TYPE', () => {
    const oldState = {
      ...INITIAL_STATE,
      gridType: DASHBOARDS_GRID_VIEW,
    };
    const newState = dashboardReducer(oldState, {
      type: CHANGE_VISIBILITY_TYPE,
      payload: DASHBOARDS_TABLE_VIEW,
    });
    expect(newState).toEqual({
      ...oldState,
      gridType: DASHBOARDS_TABLE_VIEW,
    });
  });

  test('should handle CHANGE_FULL_SCREEN_MODE', () => {
    const oldState = {
      ...INITIAL_STATE,
      fullScreenMode: false,
    };
    const newState = dashboardReducer(oldState, {
      type: CHANGE_FULL_SCREEN_MODE,
      payload: true,
    });
    expect(newState).toEqual({
      ...oldState,
      fullScreenMode: true,
    });
  });

  test('should handle CHANGE_FULL_WIDTH_MODE', () => {
    const oldState = {
      ...INITIAL_STATE,
      fullWidthMode: false,
    };
    const newState = dashboardReducer(oldState, {
      type: CHANGE_FULL_WIDTH_MODE,
      payload: true,
    });
    expect(newState).toEqual({
      ...oldState,
      fullWidthMode: true,
    });
  });

  test('should keep the unfiltered total in sync with added and removed dashboards', () => {
    const searching = dashboardReducer(INITIAL_STATE, {
      type: SET_UNFILTERED_TOTAL_DASHBOARDS,
      payload: 3000,
    });
    const removed = dashboardReducer(searching, { type: DECREASE_TOTAL_DASHBOARDS_LOCALLY });
    expect(removed.unfilteredTotal).toBe(2999);
    expect(
      dashboardReducer(removed, { type: INCREASE_TOTAL_DASHBOARDS_LOCALLY }).unfilteredTotal,
    ).toBe(3000);
  });

  test('should not count dashboards locally when there is no search', () => {
    const newState = dashboardReducer(INITIAL_STATE, { type: INCREASE_TOTAL_DASHBOARDS_LOCALLY });
    expect(newState.unfilteredTotal).toBeNull();
  });

  test.each([
    [DECREASE_TOTAL_DASHBOARDS_LOCALLY, 1, 1, 0, 0],
    [DECREASE_TOTAL_DASHBOARDS_LOCALLY, 21, 2, 20, 1],
    [INCREASE_TOTAL_DASHBOARDS_LOCALLY, 1, 1, 2, 1],
    [INCREASE_TOTAL_DASHBOARDS_LOCALLY, 20, 1, 21, 2],
  ])(
    'should update pagination on %s from %i items',
    (type, totalElements, totalPages, expectedElements, expectedPages) => {
      const oldState = {
        ...INITIAL_STATE,
        pagination: { number: 1, size: 20, totalElements, totalPages },
      };
      expect(dashboardReducer(oldState, { type }).pagination).toEqual({
        number: 1,
        size: 20,
        totalElements: expectedElements,
        totalPages: expectedPages,
      });
    },
  );

  test('should handle TOGGLE_FULL_SCREEN_MODE', () => {
    const oldState = {
      ...INITIAL_STATE,
      fullScreenMode: false,
    };
    const newState = dashboardReducer(oldState, {
      type: TOGGLE_FULL_SCREEN_MODE,
    });
    expect(newState).toEqual({
      ...oldState,
      fullScreenMode: true,
    });
    expect(
      dashboardReducer(newState, {
        type: TOGGLE_FULL_SCREEN_MODE,
      }),
    ).toEqual(oldState);
  });
});
