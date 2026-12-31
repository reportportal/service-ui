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

import { updateLaunchLocallyReducer } from 'controllers/launch/reducer';
import { NAMESPACE, UPDATE_LAUNCHES_LOCALLY } from 'controllers/launch/constants';
import { fetchErrorAction, fetchSuccessAction } from 'controllers/fetch';
import { paginationReducer } from 'controllers/pagination';
import { ALL, LATEST } from 'common/constants/reservedFilterIds';
import {
  getDeleteLaunchesResult,
  getFinishedLaunchesUpdate,
  applyFinishedLaunchesUpdate,
  getLaunchesInProgressState,
  hasFilterValues,
  isLaunchesEmptyState,
} from './utils';

describe('getDeleteLaunchesResult', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }];

  test('reports the launches missing from "successfullyDeleted" as failed', () => {
    const result = getDeleteLaunchesResult(items, {
      successfullyDeleted: [1],
      notFound: [],
      errors: [
        { errorCode: 4003, message: 'Launch is in progress' },
        { errorCode: 4003, message: 'Launch is in progress' },
      ],
    });

    expect(result.failedItems).toEqual([{ id: 2 }, { id: 3 }]);
    expect(result.successCount).toBe(1);
    expect(result.failureCount).toBe(2);
    expect(result.totalCount).toBe(3);
    expect(result.errorsText).toBe('Launch is in progress');
  });

  test('treats launches that are already gone ("notFound") as processed, not failed', () => {
    const result = getDeleteLaunchesResult(items, {
      successfullyDeleted: [1],
      notFound: [3],
      errors: [{ errorCode: 4003, message: 'Launch is in progress' }],
    });

    expect(result.failedItems).toEqual([{ id: 2 }]);
    expect(result.successCount).toBe(2);
    expect(result.failureCount).toBe(1);
    expect(result.totalCount).toBe(3);
  });

  test('reports no failure when the only missing launches are already gone', () => {
    const result = getDeleteLaunchesResult(items, {
      successfullyDeleted: [1, 2],
      notFound: [3],
      errors: [],
    });

    expect(result.failedItems).toEqual([]);
    expect(result.failureCount).toBe(0);
    expect(result.successCount).toBe(3);
  });

  test('reports no failures when every launch was deleted', () => {
    const result = getDeleteLaunchesResult(items, {
      successfullyDeleted: [1, 2, 3],
      notFound: [],
      errors: [],
    });

    expect(result.failedItems).toEqual([]);
    expect(result.successCount).toBe(3);
    expect(result.failureCount).toBe(0);
  });

  test('does not count launches that are already gone when there is no list of deleted launches', () => {
    const result = getDeleteLaunchesResult(items, {
      notFound: [3],
      errors: [{ errorCode: 4003, message: 'Launch is in progress' }],
    });

    expect(result.failureCount).toBe(1);
    expect(result.successCount).toBe(2);
  });

  test('counts the failures when the response has no list of deleted launches', () => {
    const result = getDeleteLaunchesResult(items, {
      errors: [{ errorCode: 4003, message: 'Launch is in progress' }],
    });

    expect(result.failedItems).toEqual([]);
    expect(result.failureCount).toBe(1);
    expect(result.successCount).toBe(2);
    expect(result.errorsText).toBe('Launch is in progress');
  });

  test('treats a response without a body as a full success', () => {
    expect(getDeleteLaunchesResult(items, undefined).failedItems).toEqual([]);
  });
});

describe('getFinishedLaunchesUpdate', () => {
  const launches = [
    { id: 1, status: 'IN_PROGRESS' },
    { id: 2, status: 'IN_PROGRESS' },
  ];

  test('does not touch a launch that was not part of the request', () => {
    const update = getFinishedLaunchesUpdate({
      requestedIds: [1],
      launchesWithStatus: { 1: 'PASSED' },
      launchesInProgress: [1, 2],
      launches,
    });

    expect(update.launchesInProgress).toEqual([2]);
    expect(update.finishedCount).toBe(1);
    expect(update.finishedLaunches).toHaveLength(1);
    expect(update.finishedLaunches[0]).toMatchObject({ id: 1, status: 'PASSED' });
  });

  test('stops polling a deleted launch without counting it as finished', () => {
    const update = getFinishedLaunchesUpdate({
      requestedIds: [1, 2],
      launchesWithStatus: { 1: 'PASSED' },
      launchesInProgress: [1, 2],
      launches,
    });

    expect(update.launchesInProgress).toEqual([]);
    expect(update.finishedCount).toBe(1);
    expect(update.finishedLaunches.map(({ id }) => id)).toEqual([1]);
  });

  test('counts nothing as finished when the only requested launch was deleted', () => {
    const update = getFinishedLaunchesUpdate({
      requestedIds: [2],
      launchesWithStatus: {},
      launchesInProgress: [1, 2],
      launches,
    });

    expect(update.launchesInProgress).toEqual([1]);
    expect(update.finishedCount).toBe(0);
    expect(update.finishedLaunches).toEqual([]);
  });

  test('returns nothing when the requested launches are still in progress', () => {
    expect(
      getFinishedLaunchesUpdate({
        requestedIds: [1],
        launchesWithStatus: { 1: 'IN_PROGRESS' },
        launchesInProgress: [1, 2],
        launches,
      }),
    ).toBeNull();
  });
});

describe('polling a launch deleted while in progress', () => {
  const pollOnce = (launches, state, launchesWithStatus) => {
    const update = getFinishedLaunchesUpdate({
      requestedIds: state.launchesInProgress,
      launchesWithStatus,
      launchesInProgress: state.launchesInProgress,
      launches,
    });
    // the page applies the update to the store and to its state; the store answers with a new
    // list, so getDerivedStateFromProps runs on the list that still holds the deleted launch
    const nextLaunches = updateLaunchLocallyReducer(launches, {
      type: UPDATE_LAUNCHES_LOCALLY,
      payload: update.finishedLaunches,
    });
    const nextState = { ...state, ...applyFinishedLaunchesUpdate(state, update) };
    return { ...nextState, ...getLaunchesInProgressState(nextLaunches, nextState) };
  };

  const launches = [
    { id: 1, status: 'IN_PROGRESS' },
    { id: 2, status: 'IN_PROGRESS' },
  ];
  const initialState = {
    ...getLaunchesInProgressState(launches, { prevLaunches: [], deletedLaunchIds: [] }),
    deletedLaunchIds: [],
  };

  test('starts polling both launches', () => {
    expect(initialState.launchesInProgress).toEqual([1, 2]);
  });

  test('stops polling a deleted launch when another launch finished in the same poll', () => {
    const state = pollOnce(launches, initialState, { 1: 'PASSED' });

    expect(state.launchesInProgress).toEqual([]);
  });

  test('stops polling a deleted launch when it was the only change of the poll', () => {
    const state = pollOnce(launches, initialState, { 1: 'IN_PROGRESS' });

    expect(state.launchesInProgress).toEqual([1]);
  });
});

describe('applyFinishedLaunchesUpdate', () => {
  const launches = [
    { id: 1, status: 'IN_PROGRESS' },
    { id: 2, status: 'IN_PROGRESS' },
    { id: 3, status: 'IN_PROGRESS' },
  ];
  const state = {
    launchesInProgress: [1, 2, 3],
    deletedLaunchIds: [],
    finishedLaunchesCount: null,
  };
  // both answers are read against the same rendered state, as when two polls end before a render
  const getUpdate = (launchesWithStatus) =>
    getFinishedLaunchesUpdate({
      requestedIds: [1, 2, 3],
      launchesWithStatus,
      launchesInProgress: state.launchesInProgress,
      launches,
    });

  test('keeps the deleted launches of both overlapping poll answers', () => {
    const newerUpdate = getUpdate({ 3: 'IN_PROGRESS' });
    const olderUpdate = getUpdate({ 1: 'IN_PROGRESS', 3: 'IN_PROGRESS' });

    const nextState = applyFinishedLaunchesUpdate(
      applyFinishedLaunchesUpdate(state, newerUpdate),
      olderUpdate,
    );

    expect(nextState.deletedLaunchIds).toEqual([1, 2]);
    expect(nextState.launchesInProgress).toEqual([3]);
  });

  test('adds up the finished launches of both overlapping poll answers', () => {
    const firstUpdate = getUpdate({ 1: 'PASSED', 2: 'IN_PROGRESS', 3: 'IN_PROGRESS' });
    const secondUpdate = getUpdate({ 1: 'IN_PROGRESS', 2: 'FAILED', 3: 'IN_PROGRESS' });

    const nextState = applyFinishedLaunchesUpdate(
      applyFinishedLaunchesUpdate(state, firstUpdate),
      secondUpdate,
    );

    expect(nextState.finishedLaunchesCount).toBe(2);
    expect(nextState.launchesInProgress).toEqual([3]);
  });

  test('counts a launch that both overlapping poll answers report as finished once', () => {
    const firstUpdate = getUpdate({ 1: 'PASSED', 2: 'IN_PROGRESS', 3: 'IN_PROGRESS' });
    const secondUpdate = getUpdate({ 1: 'PASSED', 2: 'IN_PROGRESS', 3: 'IN_PROGRESS' });

    const nextState = applyFinishedLaunchesUpdate(
      applyFinishedLaunchesUpdate(state, firstUpdate),
      secondUpdate,
    );

    expect(nextState.finishedLaunchesCount).toBe(1);
    expect(nextState.launchesInProgress).toEqual([2, 3]);
  });

  test('keeps the counter hidden when nothing finished', () => {
    expect(applyFinishedLaunchesUpdate(state, getUpdate({ 3: 'IN_PROGRESS' }))).toMatchObject({
      finishedLaunchesCount: null,
      deletedLaunchIds: [1, 2],
    });
  });
});

describe('hasFilterValues', () => {
  test('is false without conditions or with empty values', () => {
    expect(hasFilterValues()).toBe(false);
    expect(hasFilterValues(null)).toBe(false);
    expect(hasFilterValues({})).toBe(false);
    expect(
      hasFilterValues({
        name: { filteringField: 'name', condition: 'cnt', value: '' },
        description: { filteringField: 'description', condition: 'cnt', value: '  ' },
      }),
    ).toBe(false);
  });

  test('is true when a condition has a value', () => {
    expect(
      hasFilterValues({ name: { filteringField: 'name', condition: 'cnt', value: 'smoke' } }),
    ).toBe(true);
  });
});

describe('isLaunchesEmptyState', () => {
  const emptyProject = {
    debugMode: false,
    pageCount: 0,
    activeFilterId: ALL,
    filterConditions: {},
  };
  // what the launches page gets as pageCount after the launches request
  const pageCountAfter = (action) => paginationReducer(NAMESPACE)(undefined, action).totalPages;

  test.each([ALL, LATEST])('is true in the %s view of a project without launches', (filterId) => {
    expect(isLaunchesEmptyState({ ...emptyProject, activeFilterId: filterId })).toBe(true);
  });

  test('is false in a saved filter, in debug mode, or when a condition has a value', () => {
    expect(isLaunchesEmptyState({ ...emptyProject, activeFilterId: 42 })).toBe(false);
    expect(isLaunchesEmptyState({ ...emptyProject, debugMode: true })).toBe(false);
    expect(
      isLaunchesEmptyState({
        ...emptyProject,
        filterConditions: { name: { filteringField: 'name', condition: 'cnt', value: 'smoke' } },
      }),
    ).toBe(false);
  });

  test('is true after a successful answer without launches', () => {
    const pageCount = pageCountAfter(
      fetchSuccessAction(NAMESPACE, {
        content: [],
        page: { number: 1, size: 50, totalElements: 0, totalPages: 0 },
      }),
    );

    expect(pageCount).toBe(0);
    expect(isLaunchesEmptyState({ ...emptyProject, pageCount })).toBe(true);
  });

  test.each([ALL, LATEST])('is false in the %s view when the request fails', (filterId) => {
    const pageCount = pageCountAfter(fetchErrorAction(NAMESPACE, new Error('500')));

    expect(pageCount).toBeUndefined();
    expect(isLaunchesEmptyState({ ...emptyProject, activeFilterId: filterId, pageCount })).toBe(
      false,
    );
  });

  test('is false while the first request is on the way', () => {
    expect(isLaunchesEmptyState({ ...emptyProject, pageCount: undefined })).toBe(false);
    expect(isLaunchesEmptyState({ ...emptyProject, pageCount: null })).toBe(false);
  });
});
