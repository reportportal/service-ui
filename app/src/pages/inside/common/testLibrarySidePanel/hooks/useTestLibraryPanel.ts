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

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { isEmpty } from 'es-toolkit/compat';
import { useDispatch, useSelector } from 'react-redux';
import { VoidFn } from '@reportportal/ui-kit/common';

import {
  foldersSelector,
  getFoldersAction,
  transformedFoldersSelector,
  TransformedFolder,
} from 'controllers/testCase';
import { activeTestPlanSelector, testPlanFoldersSelector } from 'controllers/testPlan';
import type { BatchAddTestCasesRQ } from 'controllers/testPlan/types';
import { TestCase } from 'types/testCase';
import { getAllSubfolderIds } from 'common/utils/folderUtils';

import {
  PanelActionsContextValue,
  PanelStateContextValue,
  CheckboxSelectionState,
  FolderTestCases,
  NumberSet,
} from '../testLibraryPanelContext';
import { getAddedTestCaseIds, getAllCheckboxStates, markTestCasesAdded } from '../utils';

import { useBatchFolderSelection } from './useBatchFolderSelection';
import { useLibrarySearch } from './useLibrarySearch';
import { useSearchFolderSelection } from './useSearchFolderSelection';

interface UseTestLibraryPanelProps {
  isOpen: boolean;
  shouldHideAddedTestCases: boolean;
  searchQuery?: string;
  // Resolves to the ids of the test cases the plan holds after the add, or null when it failed.
  onAddTestCases: (request: BatchAddTestCasesRQ) => Promise<number[] | null>;
}

interface UseTestLibraryPanelUtils {
  actionsValue: PanelActionsContextValue;
  stateValue: PanelStateContextValue;
  selectionCount: number;
  folders: ReturnType<typeof transformedFoldersSelector>;
  hasSelection: boolean;
  clearSelection: VoidFn;
  addTestCases: (request: BatchAddTestCasesRQ) => Promise<number[] | null>;
  addToTestPlan: () => Promise<boolean>;
  selectedTestCases: TestCase[];
  testPlanId: number | null;
}

const toggleSet = (set: NumberSet, value: number): NumberSet => {
  const updatedSet = new Set(set);

  if (updatedSet.has(value)) {
    updatedSet.delete(value);
  } else {
    updatedSet.add(value);
  }

  return updatedSet;
};

const EMPTY_SET: NumberSet = new Set();

export const useTestLibraryPanel = ({
  isOpen,
  shouldHideAddedTestCases,
  searchQuery = '',
  onAddTestCases,
}: UseTestLibraryPanelProps): UseTestLibraryPanelUtils => {
  const dispatch = useDispatch();
  const [selectedTestCasesIds, setSelectedTestCasesIds] = useState<NumberSet>(new Set());
  const [selectedFolderIds, setSelectedFolderIds] = useState<NumberSet>(new Set());
  const [expandedIds, setExpandedIds] = useState<NumberSet>(new Set());
  const [testCasesMap, setTestCasesMap] = useState<Map<number, FolderTestCases>>(new Map());
  const [scrollElement, setScrollElement] = useState<HTMLElement | null>(null);
  const [batchLoadingFolderIds, setBatchLoadingFolderIds] = useState<NumberSet>(new Set());
  // Test cases added while the panel is open: also shown as added in the results of a search.
  const [addedTestCaseIds, setAddedTestCaseIds] = useState<NumberSet>(new Set());
  // Folders the user expanded or collapsed during a search (toggled against the default: every
  // folder that contains a match is expanded). Kept per query, so a new query starts clean.
  const [searchToggles, setSearchToggles] = useState<{ query: string; ids: NumberSet }>({
    query: '',
    ids: new Set(),
  });

  const isOpenRef = useRef(isOpen);
  const abortControllerRef = useRef(new AbortController());
  // The latest cache and selection, read when an add request completes.
  const latestStateRef = useRef({ testCasesMap, selectedTestCasesIds });

  const folders = useSelector(transformedFoldersSelector);
  const flatFolders = useSelector(foldersSelector);
  const activeTestPlan = useSelector(activeTestPlanSelector);
  const testPlanFolders = useSelector(testPlanFoldersSelector);
  const testPlanId = activeTestPlan?.id ?? null;

  const libraryTestPlanCountByFolderId = useMemo(
    () => new Map(testPlanFolders.map((folder) => [folder.id, folder.countOfTestCases])),
    [testPlanFolders],
  );

  const {
    appliedQuery: appliedSearchQuery,
    isLoading: isSearchLoading,
    tree: searchTree,
    seenTestCases: searchSeenTestCases,
  } = useLibrarySearch({ query: searchQuery, folders, testPlanId, isOpen });
  const isSearchActive = Boolean(appliedSearchQuery);

  const searchToggledIds =
    searchToggles.query === appliedSearchQuery ? searchToggles.ids : EMPTY_SET;

  const panelFolders = useMemo(
    () => (isSearchActive ? (searchTree?.folders ?? []) : folders),
    [isSearchActive, searchTree, folders],
  );

  // Partial folders of a search read their matching test cases from the search results; other
  // folders keep the lazily loaded library cache.
  const panelTestCasesMap = useMemo(
    () =>
      isSearchActive && searchTree
        ? markTestCasesAdded(
            new Map([...testCasesMap, ...searchTree.testCasesMap]),
            addedTestCaseIds,
          )
        : testCasesMap,
    [isSearchActive, searchTree, testCasesMap, addedTestCaseIds],
  );

  const testPlanCountByFolderId = useMemo(
    () =>
      isSearchActive && searchTree
        ? new Map([...libraryTestPlanCountByFolderId, ...searchTree.testPlanCountByFolderId])
        : libraryTestPlanCountByFolderId,
    [isSearchActive, searchTree, libraryTestPlanCountByFolderId],
  );

  const panelExpandedIds = useMemo(() => {
    if (!isSearchActive) {
      return expandedIds;
    }

    const searchExpandedIds = new Set(searchTree?.expandedIds ?? []);

    searchToggledIds.forEach((id) => {
      if (searchExpandedIds.has(id)) {
        searchExpandedIds.delete(id);
      } else {
        searchExpandedIds.add(id);
      }
    });

    return searchExpandedIds;
  }, [isSearchActive, expandedIds, searchTree, searchToggledIds]);

  const searchPartialFolderIds = searchTree?.partialFolderIds ?? EMPTY_SET;

  useEffect(() => {
    dispatch(getFoldersAction());
  }, [dispatch]);

  useEffect(() => {
    isOpenRef.current = isOpen;

    if (!isOpen) {
      // Stop folder downloads that are still running for the closed panel.
      abortControllerRef.current.abort();
      abortControllerRef.current = new AbortController();
      setSelectedTestCasesIds(new Set());
      setSelectedFolderIds(new Set());
      setExpandedIds(new Set());
      setTestCasesMap(new Map());
      setBatchLoadingFolderIds(new Set());
      setAddedTestCaseIds(new Set());
    }
  }, [isOpen]);

  useEffect(() => () => abortControllerRef.current.abort(), []);

  useEffect(() => {
    latestStateRef.current = { testCasesMap, selectedTestCasesIds };
  }, [testCasesMap, selectedTestCasesIds]);

  const updateFolderTestCases = useCallback(
    (
      folderId: number,
      newTestCases:
        | Partial<FolderTestCases>
        | ((current: FolderTestCases) => Partial<FolderTestCases>),
    ) => {
      if (!isOpenRef.current) {
        return;
      }

      setTestCasesMap((prevMap) => {
        const updatedMap = new Map(prevMap);

        const currentState = updatedMap.get(folderId) || {
          testCases: [],
          page: null,
          isLoading: false,
          addedToTestPlanIds: undefined,
        };

        updatedMap.set(folderId, {
          ...currentState,
          ...(typeof newTestCases === 'function' ? newTestCases(currentState) : newTestCases),
        });

        return updatedMap;
      });
    },
    [],
  );

  const toggleFolder = useCallback(
    (folder: TransformedFolder) => {
      if (appliedSearchQuery) {
        setSearchToggles((prevState) => ({
          query: appliedSearchQuery,
          ids: toggleSet(
            prevState.query === appliedSearchQuery ? prevState.ids : EMPTY_SET,
            folder.id,
          ),
        }));

        return;
      }

      setExpandedIds((prevState) => toggleSet(prevState, folder.id));
    },
    [appliedSearchQuery],
  );

  const toggleTestCasesSelection = useCallback((testCaseIds: number[]) => {
    setSelectedTestCasesIds((prev) =>
      testCaseIds.reduce((acc, testCaseId) => toggleSet(acc, testCaseId), prev),
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedTestCasesIds(new Set());
    setSelectedFolderIds(new Set());
  }, []);

  // The panel stays open after Add: the added test cases are shown as added and leave the
  // selection. When the whole selection was added, the selection is cleared and the footer hides.
  // planTestCaseIds: the test cases the plan holds after the add, as reported by the server.
  const handleTestCasesAdded = useCallback(
    ({ testCaseIds = [], folderIds = [] }: BatchAddTestCasesRQ, planTestCaseIds: number[]) => {
      const addedFolderIds = new Set(
        folderIds.flatMap((folderId) => getAllSubfolderIds(folderId, flatFolders)),
      );
      const reportedIds = [...testCaseIds, ...planTestCaseIds];
      const { testCasesMap: currentMap, selectedTestCasesIds: selectedIds } =
        latestStateRef.current;
      const addedIds = getAddedTestCaseIds(currentMap, reportedIds, addedFolderIds);
      const isWholeSelectionAdded =
        selectedIds.size > 0 && Array.from(selectedIds).every((id) => addedIds.has(id));

      setTestCasesMap((prevMap) =>
        markTestCasesAdded(prevMap, getAddedTestCaseIds(prevMap, reportedIds, addedFolderIds)),
      );
      setAddedTestCaseIds((prev) => new Set([...prev, ...addedIds]));

      if (isWholeSelectionAdded) {
        clearSelection();

        return;
      }

      setSelectedTestCasesIds(
        (prev) => new Set(Array.from(prev).filter((id) => !addedIds.has(id))),
      );
      setSelectedFolderIds(
        (prev) => new Set(Array.from(prev).filter((id) => !addedFolderIds.has(id))),
      );
    },
    [flatFolders, clearSelection],
  );

  // Adds from the footer buttons and from the drop zones. A failed add keeps the selection.
  const addTestCases = useCallback(
    async (request: BatchAddTestCasesRQ) => {
      const planTestCaseIds = await onAddTestCases(request);

      if (planTestCaseIds && isOpenRef.current) {
        handleTestCasesAdded(request, planTestCaseIds);
      }

      return planTestCaseIds;
    },
    [onAddTestCases, handleTestCasesAdded],
  );

  const addToTestPlan = useCallback(async () => {
    const selectedIds = Array.from(selectedTestCasesIds);

    if (isEmpty(selectedIds)) {
      return false;
    }

    return (await addTestCases({ testCaseIds: selectedIds })) !== null;
  }, [selectedTestCasesIds, addTestCases]);

  const libraryFolderSelection = useBatchFolderSelection({
    isOpenRef,
    testPlanId,
    testCasesMap,
    setTestCasesMap,
    setSelectedTestCasesIds,
    setSelectedFolderIds,
    setBatchLoadingFolderIds,
    abortControllerRef,
  });

  const { batchSelectFolder, batchDeselectFolder, getFolderAddRequest } = useSearchFolderSelection({
    tree: isSearchActive ? searchTree : null,
    setSelectedTestCasesIds,
    ...libraryFolderSelection,
  });

  const checkboxStatesMap = useMemo(() => {
    if (selectedTestCasesIds.size === 0 && selectedFolderIds.size === 0) {
      return new Map<number, CheckboxSelectionState>();
    }
    return getAllCheckboxStates(
      panelFolders,
      selectedTestCasesIds,
      selectedFolderIds,
      panelTestCasesMap,
    );
  }, [panelFolders, selectedTestCasesIds, selectedFolderIds, panelTestCasesMap]);

  const selectionCount = selectedTestCasesIds.size;

  const hasSelection = selectionCount > 0 || selectedFolderIds.size > 0;

  const selectedTestCases = useMemo(() => {
    const selectedById = new Map<number, TestCase>();

    const addIfSelected = (testCase: TestCase) => {
      if (selectedTestCasesIds.has(testCase.id)) {
        selectedById.set(testCase.id, testCase);
      }
    };

    testCasesMap.forEach(({ testCases }) => testCases.forEach(addIfSelected));
    // Test cases selected during a search, also after the search is cleared or changed.
    searchSeenTestCases.forEach(addIfSelected);

    return Array.from(selectedById.values());
  }, [testCasesMap, searchSeenTestCases, selectedTestCasesIds]);

  const actionsValue: PanelActionsContextValue = useMemo(
    () => ({
      isOpenRef,
      setScrollElement,
      toggleTestCasesSelection,
      updateFolderTestCases,
      toggleFolder,
      batchSelectFolder,
      batchDeselectFolder,
      getFolderAddRequest,
    }),
    [
      isOpenRef,
      setScrollElement,
      toggleTestCasesSelection,
      updateFolderTestCases,
      toggleFolder,
      batchSelectFolder,
      batchDeselectFolder,
      getFolderAddRequest,
    ],
  );

  const stateValue: PanelStateContextValue = useMemo(
    () => ({
      selectedIds: selectedTestCasesIds,
      selectedFolderIds,
      testCasesMap: panelTestCasesMap,
      checkboxStatesMap,
      testPlanId,
      expandedFolderIds: panelExpandedIds,
      scrollElement,
      batchLoadingFolderIds,
      shouldHideAddedTestCases,
      testPlanCountByFolderId,
      selectedTestCases,
      folders: panelFolders,
      searchQuery: appliedSearchQuery,
      isSearchLoading,
      searchPartialFolderIds,
    }),
    [
      selectedTestCasesIds,
      selectedFolderIds,
      panelTestCasesMap,
      checkboxStatesMap,
      testPlanId,
      panelExpandedIds,
      scrollElement,
      batchLoadingFolderIds,
      shouldHideAddedTestCases,
      testPlanCountByFolderId,
      selectedTestCases,
      panelFolders,
      appliedSearchQuery,
      isSearchLoading,
      searchPartialFolderIds,
    ],
  );

  return {
    actionsValue,
    stateValue,
    folders,
    selectionCount,
    hasSelection,
    clearSelection,
    addTestCases,
    addToTestPlan,
    selectedTestCases,
    testPlanId,
  };
};
