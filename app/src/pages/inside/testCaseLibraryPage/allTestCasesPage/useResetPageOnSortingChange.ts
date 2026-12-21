/*
 * Copyright 2025 EPAM Systems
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

import { useEffect, useRef } from 'react';
import { TestCaseSorting } from 'controllers/testCase/sorting';

// A sorting change, whether made in this tab or saved in another one, starts the list from the
// first page. Settings events that leave the sorting as it was keep the page.
export const useResetPageOnSortingChange = (
  sorting: TestCaseSorting,
  offset: number,
  resetToFirstPage: () => void,
) => {
  const sortingKey = `${sorting.field}|${sorting.direction}`;
  const previousSortingKeyRef = useRef(sortingKey);

  useEffect(() => {
    if (previousSortingKeyRef.current === sortingKey) {
      return;
    }

    previousSortingKeyRef.current = sortingKey;

    if (offset > 0) {
      resetToFirstPage();
    }
    // Only a sorting change resets the page, not a change of page or of the reset callback
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortingKey]);
};
