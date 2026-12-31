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

import { readBatchResult } from 'common/utils/apiResponse';
import { IN_PROGRESS } from 'common/constants/testStatuses';
import { ALL, LATEST } from 'common/constants/reservedFilterIds';

// DeleteBulkRS answers 200 even when some launches were not deleted: the launches that are not
// listed in `successfullyDeleted` failed (their ErrorRS entries carry no id), except those in
// `notFound`, which are already gone (e.g. deleted by another user) and count as processed.
export const getDeleteLaunchesResult = (items, response) => {
  const result = readBatchResult(response, items.length);
  const deleted = response?.successfullyDeleted;
  const notFound = Array.isArray(response?.notFound) ? response.notFound : [];
  const messages = [...new Set(result.errors.map(({ message }) => message).filter(Boolean))];
  const errorsText = messages.join(' ');
  // without the list of deleted ids the failed launches are unknown, only their number is
  if (!Array.isArray(deleted)) {
    const failureCount = Math.max(result.failureCount - notFound.length, 0);
    return {
      ...result,
      successCount: Math.max(result.totalCount - failureCount, 0),
      failureCount,
      failedItems: [],
      errorsText,
    };
  }
  const goneIds = new Set([...deleted, ...notFound].map(String));
  const failedItems = items.filter((item) => !goneIds.has(String(item.id)));
  return {
    ...result,
    successCount: items.length - failedItems.length,
    failureCount: failedItems.length,
    totalCount: items.length,
    failedItems,
    errorsText,
  };
};

// Applies a launch status poll answer: only the launches that were asked about can be finished, so
// launches that appeared while the request was in flight stay in progress until the next poll.
export const getFinishedLaunchesUpdate = ({
  requestedIds = [],
  launchesWithStatus = {},
  launchesInProgress = [],
  launches = [],
}) => {
  // a launch missing from the answer was deleted: it stops being polled but did not finish
  const finishedIds = requestedIds.filter(
    (id) => launchesInProgress.includes(id) && launchesWithStatus[id] !== IN_PROGRESS,
  );
  if (!finishedIds.length) {
    return null;
  }
  const endTime = Date.now();
  return {
    finishedIds,
    launchesInProgress: launchesInProgress.filter((id) => !finishedIds.includes(id)),
    finishedCount: finishedIds.filter((id) => launchesWithStatus[id]).length,
    deletedIds: finishedIds.filter((id) => !launchesWithStatus[id]),
    finishedLaunches: launches
      .filter(
        (item) => finishedIds.includes(item.id) && !item.endTime && launchesWithStatus[item.id],
      )
      .map((item) => ({ ...item, endTime, status: launchesWithStatus[item.id] })),
  };
};

// Applies a poll update to the latest page state, as a setState updater does: two poll answers that
// arrive before a render both build on the state the other one left, so neither loses the launches
// the other one found finished or deleted.
export const applyFinishedLaunchesUpdate = (state, update) => {
  const deletedLaunchIds = [...state.deletedLaunchIds];
  update.deletedIds.forEach((id) => {
    if (!deletedLaunchIds.includes(id)) {
      deletedLaunchIds.push(id);
    }
  });
  // a launch that an earlier answer already finished is not counted twice
  const finishedCount = update.finishedIds.filter(
    (id) => state.launchesInProgress.includes(id) && !update.deletedIds.includes(id),
  ).length;
  return {
    launchesInProgress: state.launchesInProgress.filter((id) => !update.finishedIds.includes(id)),
    deletedLaunchIds,
    // null hides the counter, which a 0 would render as text
    finishedLaunchesCount: (state.finishedLaunchesCount ?? 0) + finishedCount || null,
  };
};

// Derives the polled launches from the list. The list is replaced on every local update while a
// deleted launch stays in it as IN_PROGRESS until the next fetch, so the ids the poller found
// deleted are kept out; otherwise the deleted launch would be polled again forever.
export const getLaunchesInProgressState = (launches, prevState) =>
  prevState.prevLaunches !== launches
    ? {
        prevLaunches: launches,
        launchesInProgress: launches
          .filter(
            (item) => item.status === IN_PROGRESS && !prevState.deletedLaunchIds.includes(item.id),
          )
          .map((item) => item.id),
      }
    : null;

// Whether any filter condition has a value, so an empty list means "no results", not "no launches"
export const hasFilterValues = (conditions = {}) =>
  Object.values(conditions || {}).some(
    (condition) =>
      condition?.value !== undefined &&
      condition?.value !== null &&
      String(condition.value).trim() !== '',
  );

// The project has no launches: the request has ended with an empty list (pageCount is 0 only after a successful
// answer, a failed request leaves it empty) and no filter narrows the list (an empty filtered list is "No results")
export const isLaunchesEmptyState = ({ debugMode, pageCount, activeFilterId, filterConditions }) =>
  !debugMode &&
  pageCount === 0 &&
  [ALL, LATEST].includes(activeFilterId) &&
  !hasFilterValues(filterConditions);
