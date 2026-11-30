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

import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';

import { projectKeySelector } from 'controllers/project';
import { TransformedFolder } from 'controllers/testCase';
import { useNotification } from 'common/hooks';
import { ERROR_CANCELED } from 'common/utils/fetch';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { TestCase } from 'types/testCase';

import { fetchAllTestCases, TEST_CASES_FETCH_PAGE_SIZE } from '../utils/fetchAllTestCases';
import { buildSearchTree, SearchTree } from '../utils/buildSearchTree';

export const TEST_CASE_NAME_SEARCH_FILTER_KEY = 'filter.cnt.name';
export const LIBRARY_SEARCH_DELAY_MS = 300;

interface SearchResult {
  query: string;
  testCases: TestCase[];
  testPlanTestCaseIds: Set<number>;
}

interface UseLibrarySearchParams {
  query: string;
  folders: TransformedFolder[];
  testPlanId: number | null;
  isOpen: boolean;
}

export interface LibrarySearch {
  /** The trimmed query the results belong to; empty when the search is off. */
  appliedQuery: string;
  isLoading: boolean;
  tree: SearchTree | null;
  seenTestCases: Map<number, TestCase>;
}

/**
 * Search in the Test Library side panel (EPMRPP-116273): folder names are matched in the loaded
 * folder list, test case names on the server (`filter.cnt.name`), together with the test cases of
 * the same query that are already in the Test Plan.
 */
export const useLibrarySearch = ({
  query,
  folders,
  testPlanId,
  isOpen,
}: UseLibrarySearchParams): LibrarySearch => {
  const projectKey = useSelector(projectKeySelector);
  const { showErrorNotification } = useNotification();
  const trimmedQuery = isOpen ? query.trim() : '';
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  // Every test case a search returned while the panel is open: a test case selected during
  // a search keeps its data after the search is cleared (used by "Add & Create Launch" and drag).
  const [seenTestCases, setSeenTestCases] = useState<Map<number, TestCase>>(new Map());

  useEffect(() => {
    // An empty or closed search drops the cached result, so the same query typed again is
    // requested again (the plan may have changed in between).
    const timeoutId = setTimeout(
      () => {
        setDebouncedQuery(trimmedQuery);

        if (!trimmedQuery) {
          setResult(null);
        }
      },
      trimmedQuery ? LIBRARY_SEARCH_DELAY_MS : 0,
    );

    return () => clearTimeout(timeoutId);
  }, [trimmedQuery]);

  useEffect(() => {
    if (!debouncedQuery || !projectKey) {
      return undefined;
    }

    const controller = new AbortController();
    const baseParams = {
      [TEST_CASE_NAME_SEARCH_FILTER_KEY]: debouncedQuery,
      offset: 0,
      limit: TEST_CASES_FETCH_PAGE_SIZE,
    };

    Promise.all([
      fetchAllTestCases(projectKey, baseParams, [], controller.signal),
      testPlanId == null
        ? Promise.resolve([] as TestCase[])
        : fetchAllTestCases(
            projectKey,
            { ...baseParams, 'filter.eq.testPlanId': testPlanId },
            [],
            controller.signal,
          ),
    ])
      .then(([testCases, testPlanTestCases]) => {
        if (!controller.signal.aborted) {
          setSeenTestCases((previous) => {
            const next = new Map(previous);

            testCases.forEach((testCase) => next.set(testCase.id, testCase));

            return next;
          });
          setResult({
            query: debouncedQuery,
            testCases,
            testPlanTestCaseIds: new Set(testPlanTestCases.map(({ id }) => id)),
          });
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error as Error)?.message === ERROR_CANCELED) {
          return;
        }

        const message = getApiErrorMessage(error);

        showErrorNotification({
          messageId: message ? undefined : 'errorOccurredTryAgain',
          message,
        });
        setResult({ query: debouncedQuery, testCases: [], testPlanTestCaseIds: new Set() });
      });

    return () => controller.abort();
  }, [debouncedQuery, projectKey, testPlanId, showErrorNotification]);

  const currentResult = result?.query === trimmedQuery ? result : null;

  const tree = useMemo(
    () =>
      currentResult
        ? buildSearchTree({
            folders,
            query: currentResult.query,
            matchedTestCases: currentResult.testCases,
            testPlanTestCaseIds: currentResult.testPlanTestCaseIds,
          })
        : null,
    [currentResult, folders],
  );

  return {
    appliedQuery: trimmedQuery,
    isLoading: Boolean(trimmedQuery) && !currentResult,
    tree,
    seenTestCases,
  };
};
