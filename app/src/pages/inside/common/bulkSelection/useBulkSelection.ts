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

import { useCallback, useMemo, useState } from 'react';

import { BatchSelection, SelectableRow } from './types';

type SelectionState<R> =
  | { mode: 'rows'; rows: R[] }
  | { mode: 'all'; filter: Record<string, string[]>; excludedIds: number[] };

const nothingSelected = <R>(): SelectionState<R> => ({ mode: 'rows', rows: [] });

interface UseBulkSelectionParams<T, R extends SelectableRow> {
  /** Items of the current page. */
  pageItems: T[];
  /** The row a selected item is stored as. */
  toRow: (item: T) => R;
  /** Number of items of the list on all pages. */
  totalCount: number;
  totalPages: number;
  /** Filter parameters of the list request; "Select all" covers the items they match. */
  filter: Record<string, string[]>;
  /** The selection is cleared when it changes (another folder, search or filter). */
  scopeKey: string;
  /**
   * When false, rows selected one by one are kept only while they are on the page, so a bulk
   * action applies to rows the user can see. "Select all" is not affected.
   */
  keepRowsAcrossPages?: boolean;
}

/**
 * Selection of a paginated list with bulk actions. Rows are selected one by one or on the page;
 * "Select all" selects every item of the list on every page. After "Select all", unchecking an
 * item excludes it, and the items of other pages show as selected.
 */
export const useBulkSelection = <T, R extends SelectableRow>({
  pageItems,
  toRow,
  totalCount,
  totalPages,
  filter,
  scopeKey,
  keepRowsAcrossPages = true,
}: UseBulkSelectionParams<T, R>) => {
  const [state, setState] = useState<SelectionState<R>>(nothingSelected);
  const [scope, setScope] = useState(scopeKey);
  const [prunedForItems, setPrunedForItems] = useState(pageItems);

  const [knownTotalCount, setKnownTotalCount] = useState(totalCount);

  if (scope !== scopeKey) {
    setScope(scopeKey);
    setState(nothingSelected<R>());
  }

  if (!keepRowsAcrossPages && prunedForItems !== pageItems) {
    setPrunedForItems(pageItems);
    const pageIds = new Set(pageItems.map((item) => toRow(item).id));

    setState((current) =>
      current.mode === 'rows'
        ? { mode: 'rows', rows: current.rows.filter((row) => pageIds.has(row.id)) }
        : current,
    );
  }

  // Paging and sorting keep the total. When it changes in the same scope (for example, a deleted
  // subfolder took test cases with it), the exclusions may name items that left the list, so the
  // count of "Select all" would be wrong: it is cleared.
  if (knownTotalCount !== totalCount) {
    setKnownTotalCount(totalCount);

    if (state.mode === 'all') {
      setState(nothingSelected<R>());
    }
  }

  // Needed after "Select all" only: rows selected one by one are kept as they were given
  const isAllSelected = state.mode === 'all';
  const pageRows = useMemo(
    () => (isAllSelected ? pageItems.map(toRow) : []),
    [isAllSelected, pageItems, toRow],
  );

  const selectedRows = useMemo(() => {
    if (state.mode === 'rows') {
      return state.rows;
    }

    const excludedIds = new Set(state.excludedIds);

    return pageRows.filter((row) => !excludedIds.has(row.id));
  }, [state, pageRows]);

  const selectedRowIds = useMemo(() => selectedRows.map((row) => row.id), [selectedRows]);

  const selectedCount =
    state.mode === 'all' ? Math.max(totalCount - state.excludedIds.length, 0) : state.rows.length;

  const selection = useMemo<BatchSelection | undefined>(
    () =>
      state.mode === 'all'
        ? { selectAll: true, filter: state.filter, excludedIds: state.excludedIds }
        : undefined,
    [state],
  );

  const handleSelectedRows = useCallback(
    (rows: R[]) => {
      setState((current) => {
        if (current.mode === 'rows') {
          return { mode: 'rows', rows };
        }

        // The rows of the page given back by the list: the unchecked ones become exclusions
        const checkedIds = new Set(rows.map((row) => row.id));
        const pageIds = pageRows.map((row) => row.id);
        const excludedIds = [
          ...current.excludedIds.filter((id) => !pageIds.includes(id)),
          ...pageIds.filter((id) => !checkedIds.has(id)),
        ];

        return excludedIds.length >= totalCount
          ? nothingSelected<R>()
          : { ...current, excludedIds };
      });
    },
    [pageRows, totalCount],
  );

  const selectAll = useCallback(() => {
    setState({ mode: 'all', filter, excludedIds: [] });
  }, [filter]);

  const clearSelection = useCallback(() => setState(nothingSelected<R>()), []);

  // Selects exactly these rows, also after "Select all" (for example, the rows a bulk action
  // could not change)
  const replaceSelection = useCallback((rows: R[]) => setState({ mode: 'rows', rows }), []);

  // Drops rows selected one by one (for example, of a deleted folder). An updater, so a reset in
  // the same render is kept. "Select all" is resolved by the server and is not affected.
  const removeRows = useCallback(
    (isRemoved: (row: R) => boolean) =>
      setState((current) =>
        current.mode === 'rows'
          ? { mode: 'rows', rows: current.rows.filter((row) => !isRemoved(row)) }
          : current,
      ),
    [],
  );

  return {
    selectedRows,
    selectedRowIds,
    selectedCount,
    selection,
    isAnyRowSelected: selectedCount > 0,
    // Shown on lists of several pages until every item is selected
    canSelectAll: totalPages > 1 && selectedCount > 0 && selectedCount < totalCount,
    handleSelectedRows,
    selectAll,
    clearSelection,
    replaceSelection,
    removeRows,
  };
};
