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
  getFoldersAction,
  transformedFoldersSelector,
  TransformedFolder,
} from 'controllers/testCase';
import { activeTestPlanSelector, testPlanFoldersSelector } from 'controllers/testPlan';
import type { BatchAddTestCasesRQ } from 'controllers/testPlan/types';
import { TestCase } from 'types/testCase';

import {
  PanelActionsContextValue,
  PanelStateContextValue,
  CheckboxSelectionState,
  FolderTestCases,
  NumberSet,
} from '../testLibraryPanelContext';
import { getAllCheckboxStates } from '../utils';

import { useBatchFolderSelection } from './useBatchFolderSelection';
import { useLibrarySearch } from './useLibrarySearch';
import { useSearchFolderSelection } from './useSearchFolderSelection';

interface UseTestLibraryPanelProps {
  isOpen: boolean;
  shouldHideAddedTestCases: boolean;
  searchQuery?: string;
  onAddTestCases: (request: BatchAddTestCasesRQ) => Promise<number[] | null>;
  onClose: VoidFn;
}

interface UseTestLibraryPanelUtils {
  actionsValue: PanelActionsContextValue;
  stateValue: PanelStateContextValue;
  selectionCount: number;
  folders: ReturnType<typeof transformedFoldersSelector>;
  hasSelection: boolean;
  clearSelection: VoidFn;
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
  onClose,
}: UseTestLibraryPanelProps): UseTestLibraryPanelUtils => {
  const dispatch = useDispatch();
  const [selectedTestCasesIds, setSelectedTestCasesIds] = useState<NumberSet>(new Set());
  const [selectedFolderIds, setSelectedFolderIds] = useState<NumberSet>(new Set());
  const [expandedIds, setExpandedIds] = useState<NumberSet>(new Set());
  const [testCasesMap, setTestCasesMap] = useState<Map<number, FolderTestCases>>(new Map());
  const [scrollElement, setScrollElement] = useState<HTMLElement | null>(null);
  const [batchLoadingFolderIds, setBatchLoadingFolderIds] = useState<NumberSet>(new Set());
  // Folders the user expanded or collapsed during a search (toggled against the default: every
  // folder that contains a match is expanded). Kept per query, so a new query starts clean.
  const [searchToggles, setSearchToggles] = useState<{ query: string; ids: NumberSet }>({
    query: '',
    ids: new Set(),
  });

  const isOpenRef = useRef(isOpen);
  const abortControllerRef = useRef(new AbortController());

  const folders = useSelector(transformedFoldersSelector);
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
        ? new Map([...testCasesMap, ...searchTree.testCasesMap])
        : testCasesMap,
    [isSearchActive, searchTree, testCasesMap],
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
    }
  }, [isOpen]);

  useEffect(() => () => abortControllerRef.current.abort(), []);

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

  const addToTestPlan = useCallback(async () => {
    const selectedIds = Array.from(selectedTestCasesIds);

    if (isEmpty(selectedIds)) {
      return false;
    }

    const isSuccess = (await onAddTestCases({ testCaseIds: selectedIds })) !== null;

    if (isSuccess) {
      clearSelection();
      onClose();
    }

    return isSuccess;
  }, [selectedTestCasesIds, onAddTestCases, clearSelection, onClose]);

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
    addToTestPlan,
    selectedTestCases,
    testPlanId,
  };
};
