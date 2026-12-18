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

import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';

import { useBulkSelection } from './useBulkSelection';

interface Item {
  id: number;
}

const toRow = (item: Item) => ({ id: item.id });
const page = (...ids: number[]) => ids.map((id) => ({ id }));
const FILTER = { 'filter.eq.testFolderId': ['4'] };

type Result = ReturnType<typeof useBulkSelection<Item, { id: number }>>;

interface HookProps {
  pageItems: Item[];
  totalCount?: number;
  totalPages?: number;
  scopeKey?: string;
  keepRowsAcrossPages?: boolean;
}

/**
 * Renders the hook in a harness; rerender() changes the page or the scope like the list does.
 */
const renderSelection = (initial: HookProps) => {
  let result = {} as Result;
  const capture = (current: Result) => {
    result = current;
  };
  const Harness = ({
    pageItems,
    totalCount = 7,
    totalPages = 3,
    scopeKey = 'folder-4',
    keepRowsAcrossPages,
  }: HookProps) => {
    capture(
      useBulkSelection({
        pageItems,
        toRow,
        totalCount,
        totalPages,
        filter: FILTER,
        scopeKey,
        keepRowsAcrossPages,
      }),
    );
    return null;
  };
  const root = createRoot(document.createElement('div'));
  const rerender = (props: HookProps) => act(() => root.render(createElement(Harness, props)));

  rerender(initial);

  return {
    current: () => result,
    rerender,
    run: (callback: (current: Result) => void) => act(() => callback(result)),
  };
};

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});

describe('useBulkSelection', () => {
  test('selects rows one by one and offers "Select all" on a list of several pages', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.handleSelectedRows([{ id: 1 }, { id: 2 }]));

    expect(hook.current().selectedCount).toBe(2);
    expect(hook.current().selection).toBeUndefined();
    expect(hook.current().canSelectAll).toBe(true);
  });

  test.each([
    ['the list has one page', { totalPages: 1, totalCount: 3 }],
    ['every item is selected', { totalPages: 3, totalCount: 3 }],
  ])('does not offer "Select all" when %s', (_, props) => {
    const hook = renderSelection({ pageItems: page(1, 2, 3), ...props });

    hook.run((current) => current.handleSelectedRows(page(1, 2, 3)));

    expect(hook.current().canSelectAll).toBe(false);
  });

  test('"Select all" selects every item, on other pages too', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.handleSelectedRows([{ id: 1 }]));
    hook.run((current) => current.selectAll());

    expect(hook.current().selectedCount).toBe(7);
    expect(hook.current().selection).toEqual({ selectAll: true, filter: FILTER, excludedIds: [] });
    expect(hook.current().canSelectAll).toBe(false);

    hook.rerender({ pageItems: page(4, 5, 6) });

    expect(hook.current().selectedRowIds).toEqual([4, 5, 6]);
  });

  test('unchecking an item after "Select all" excludes it and offers "Select all" again', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.selectAll());
    hook.run((current) => current.handleSelectedRows([{ id: 1 }, { id: 3 }]));

    expect(hook.current().selectedCount).toBe(6);
    expect(hook.current().selectedRowIds).toEqual([1, 3]);
    expect(hook.current().selection?.excludedIds).toEqual([2]);
    expect(hook.current().canSelectAll).toBe(true);

    // Checking it again, here with the page checkbox, removes the exclusion
    hook.run((current) => current.handleSelectedRows(page(1, 2, 3)));

    expect(hook.current().selection?.excludedIds).toEqual([]);
  });

  test('unchecking every item after "Select all" clears the selection', () => {
    const hook = renderSelection({ pageItems: page(1, 2), totalCount: 2, totalPages: 1 });

    hook.run((current) => current.selectAll());
    hook.run((current) => current.handleSelectedRows([]));

    expect(hook.current().isAnyRowSelected).toBe(false);
    expect(hook.current().selection).toBeUndefined();
  });

  test('a new total of the same list clears "Select all": its exclusions may have left the list', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.selectAll());
    hook.run((current) => current.handleSelectedRows([{ id: 1 }]));
    hook.rerender({ pageItems: page(1), totalCount: 5 });

    expect(hook.current().selectedCount).toBe(0);
    expect(hook.current().selectedRowIds).toEqual([]);
    expect(hook.current().selection).toBeUndefined();
  });

  test('a new total of the same list keeps rows selected one by one', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.handleSelectedRows([{ id: 1 }, { id: 3 }]));
    hook.rerender({ pageItems: page(1, 3), totalCount: 5 });

    expect(hook.current().selectedRowIds).toEqual([1, 3]);
  });

  test.each([
    [
      'Clear Selection',
      (hook: ReturnType<typeof renderSelection>) => hook.run((current) => current.clearSelection()),
    ],
    [
      'another folder, search or filter',
      (hook: ReturnType<typeof renderSelection>) =>
        hook.rerender({ pageItems: page(1, 2, 3), scopeKey: 'folder-5' }),
    ],
  ])('%s resets the selection to nothing', (_, reset) => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.selectAll());
    reset(hook);

    expect(hook.current().selectedCount).toBe(0);
    expect(hook.current().selection).toBeUndefined();
  });

  test('without keepRowsAcrossPages, rows checked one by one leave with their page', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3), keepRowsAcrossPages: false });

    hook.run((current) => current.handleSelectedRows([{ id: 1 }, { id: 2 }]));
    hook.rerender({ pageItems: page(2, 4), keepRowsAcrossPages: false });

    expect(hook.current().selectedRowIds).toEqual([2]);

    // "Select all" is not pruned
    hook.run((current) => current.selectAll());
    hook.rerender({ pageItems: page(5, 6), keepRowsAcrossPages: false });

    expect(hook.current().selectedCount).toBe(7);
  });

  test('replaceSelection selects exactly the given rows, also after "Select all"', () => {
    const hook = renderSelection({ pageItems: page(1, 2, 3) });

    hook.run((current) => current.selectAll());
    hook.run((current) => current.replaceSelection([{ id: 3 }]));

    expect(hook.current().selection).toBeUndefined();
    expect(hook.current().selectedRowIds).toEqual([3]);
  });
});
