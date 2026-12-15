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

import { useCallback, useEffect, useRef } from 'react';
import { useDispatch, useSelector, useStore } from 'react-redux';

import { fetch } from 'common/utils';
import { URLS } from 'common/urls';
import { useNotification } from 'common/hooks';
import { projectKeySelector } from 'controllers/project';
import { locationQuerySelector, urlFolderIdSelector } from 'controllers/pages';
import { testCasesPageSelector, testCasesSelector } from 'controllers/testCase';
import { setTestCasesAction } from 'controllers/testCase/actionCreators';
import type { TestCase } from 'types/testCase';

import { useRefetchCurrentTestCases } from './useRefetchCurrentTestCases';

export type ReorderPlacement = 'before' | 'after';

export interface ReorderTestCasesParams {
  folderId: number;
  // In the order of the list; they move as one block
  testCaseIds: number[];
  anchorTestCaseId: number;
  placement: ReorderPlacement;
}

// Moves the test cases as one block, in their current order, before or after the anchor
export const moveTestCases = <T extends { id: number }>(
  items: T[],
  movedIds: number[],
  anchorId: number,
  placement: ReorderPlacement,
): T[] => {
  const moved = items.filter(({ id }) => movedIds.includes(id));
  const rest = items.filter(({ id }) => !movedIds.includes(id));
  const anchorIndex = rest.findIndex(({ id }) => id === anchorId);

  if (anchorIndex === -1 || moved.length === 0) {
    return items;
  }

  const insertIndex = placement === 'before' ? anchorIndex : anchorIndex + 1;

  return [...rest.slice(0, insertIndex), ...moved, ...rest.slice(insertIndex)];
};

interface ReorderQueue {
  tail: Promise<void>;
  pending: number;
  hasFailed: boolean;
}

const reorderQueues = new Map<string, ReorderQueue>();

/**
 * Runs the requests of one key one after another, in the order they were added, so the server
 * applies the drops in the order they were made. `onFailed` is called once, after the last
 * request of the key has settled, if any of them failed.
 */
export const enqueueReorderRequest = (
  key: string,
  request: () => Promise<unknown>,
  onFailed: () => void,
): Promise<void> => {
  const queue = reorderQueues.get(key) ?? { tail: Promise.resolve(), pending: 0, hasFailed: false };

  queue.pending += 1;
  queue.tail = queue.tail
    .then(request)
    .catch(() => {
      queue.hasFailed = true;
    })
    .then(() => {
      queue.pending -= 1;

      if (queue.pending > 0) {
        return;
      }

      reorderQueues.delete(key);

      if (queue.hasFailed) {
        onFailed();
      }
    });
  reorderQueues.set(key, queue);

  return queue.tail;
};

const getListScope = (state: unknown) =>
  JSON.stringify({
    folderId: urlFolderIdSelector(state as Parameters<typeof urlFolderIdSelector>[0]),
    query: locationQuerySelector(state as Parameters<typeof locationQuerySelector>[0]) ?? {},
  });

export const useReorderTestCases = () => {
  const dispatch = useDispatch();
  const store = useStore();
  const projectKey = useSelector(projectKeySelector);
  const testCases = useSelector(testCasesSelector);
  const page = useSelector(testCasesPageSelector);
  const refetchCurrentTestCases = useRefetchCurrentTestCases();
  const refetchRef = useRef(refetchCurrentTestCases);
  const { showErrorNotification } = useNotification();

  useEffect(() => {
    refetchRef.current = refetchCurrentTestCases;
  }, [refetchCurrentTestCases]);

  const reorderTestCases = useCallback(
    ({ folderId, testCaseIds, anchorTestCaseId, placement }: ReorderTestCasesParams) => {
      // Optimistic: the page keeps the same test cases, only their order changes
      dispatch(
        setTestCasesAction({
          content: moveTestCases<TestCase>(testCases, testCaseIds, anchorTestCaseId, placement),
          page,
        }),
      );

      const scope = getListScope(store.getState());

      return enqueueReorderRequest(
        `${projectKey}/${folderId}`,
        () =>
          fetch(URLS.testFolderTestCaseOrder(projectKey, folderId), {
            method: 'PATCH',
            data: {
              testCaseIds,
              ...(placement === 'before'
                ? { beforeTestCaseId: anchorTestCaseId }
                : { afterTestCaseId: anchorTestCaseId }),
            },
          }),
        () => {
          showErrorNotification({ messageId: 'errorOccurredTryAgain' });

          // Another folder, page or filter loaded its own list from the server meanwhile
          const state = store.getState();

          if (projectKeySelector(state) === projectKey && getListScope(state) === scope) {
            refetchRef.current();
          }
        },
      );
    },
    [dispatch, store, projectKey, testCases, page, showErrorNotification],
  );

  return { reorderTestCases };
};
