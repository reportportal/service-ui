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

import {
  takeEvery,
  call,
  select,
  all,
  put,
  fork,
  cancel,
  takeLatest,
  cancelled,
  race,
  take,
} from 'redux-saga/effects';
import { Task } from 'redux-saga';
import { omit } from 'es-toolkit';
import { isEmpty } from 'es-toolkit/compat';
import { URLS } from 'common/urls';
import { fetch, delayedPut } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { ERROR_CANCELED } from 'common/utils/fetch';
import { fetchSuccessAction, fetchErrorAction } from 'controllers/fetch';
import { FETCH_START } from 'controllers/fetch/constants';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPOGRAPHY_COLOR_TYPES,
  WARNING_NOTIFICATION_DURATION,
  showDefaultErrorNotification,
  showErrorNotification,
  showNotification,
  showSuccessNotification,
} from 'controllers/notification';
import { FETCH_PROJECT_SUCCESS, projectKeySelector } from 'controllers/project';
import { SPINNER_DEBOUNCE } from 'pages/inside/common/constants';
import { TestCasePageDefaultValues } from 'pages/inside/common/testCaseList/constants';
import { buildTestCaseFilterParams } from 'pages/inside/common/testCaseList/filterSidePanel/utils';
import {
  addSearchValue,
  buildTestCaseSearchParams,
} from 'pages/inside/common/testCaseList/filterSidePanel/searchConditions/utils';
import { hideModalAction } from 'controllers/modal';
import {
  GET_FOLDERS,
  CREATE_FOLDER,
  DELETE_FOLDER,
  GET_TEST_CASES_BY_FOLDER_ID,
  GET_ALL_TEST_CASES,
  GET_TEST_CASE_DETAILS,
  GET_TEST_CASE_DETAILS_FAILURE,
  GET_TEST_CASE_DETAILS_SUCCESS,
  NAMESPACE,
  RENAME_FOLDER,
  GET_FILTERED_FOLDERS,
} from './constants';
import {
  Folder,
  GetTestCasesByFolderIdAction,
  GetAllTestCasesAction,
  CreateFolderAction,
  DeleteFolderAction,
  RenameFolderAction,
  TestCaseDetailsAction,
  GetFoldersAction,
  GetFilteredFoldersAction,
} from './types';
import {
  setFoldersFetchedAction,
  createFoldersSuccessAction,
  startCreatingFolderAction,
  stopCreatingFolderAction,
  startLoadingFolderAction,
  stopLoadingFolderAction,
  CreateFolderParams,
  startLoadingTestCasesAction,
  stopLoadingTestCasesAction,
  setTestCasesAction,
  deleteFolderSuccessAction,
  renameFolderSuccessAction,
  getTestCaseByFolderIdAction,
  expandFoldersToLevelAction,
  setFilteredFoldersAction,
  startLoadingFilteredFoldersAction,
  stopLoadingFilteredFoldersAction,
} from './actionCreators';
import {
  FolderTreeViewMode,
  FolderTreeViewModeScope,
  getAllFolderIdsToDelete,
  getFolderFilterForViewMode,
  getFolderTreeViewMode,
  getParentFoldersIds,
} from 'common/utils/folderUtils';
import { userIdSelector } from 'controllers/user';
import { fetchAllFolders } from './utils/fetchAllFolders';
import { TestCase } from 'types/testCase';
import { Page } from 'types/common';
import {
  areFoldersFetchedSelector,
  foldersSelector,
  testCaseDetailsSelector,
  testCasesPageSelector,
} from 'controllers/testCase/selectors';
import {
  TEST_CASE_LIBRARY_PAGE,
  pageSelector,
  urlOrganizationSlugSelector,
  urlProjectSlugSelector,
  urlFolderIdSelector,
  locationSelector,
} from 'controllers/pages';
import { MANUAL_LAUNCH_FOLDER_SEARCH_FILTER_KEY } from 'controllers/manualLaunch/constants';
import { getTestCaseSortParam, getTestCaseSorting } from './sorting';

function* selectTestCaseSortParam(isFolder: boolean): Generator<unknown, string, unknown> {
  const userId = (yield select(userIdSelector)) as string | undefined;

  return getTestCaseSortParam(getTestCaseSorting(userId, isFolder));
}

function* getTestCasesByFolderId(action: GetTestCasesByFolderIdAction): Generator {
  const controller = new AbortController();
  yield put(startLoadingTestCasesAction());

  try {
    const {
      folderId,
      offset,
      limit,
      testCasesSearchParams,
      filterPriorities,
      filterTags,
      filterRequirements,
      filterSearch,
    } = action.payload;
    const projectKey = (yield select(projectKeySelector)) as string;
    const userId = (yield select(userIdSelector)) as string | undefined;
    const viewMode = getFolderTreeViewMode(userId, FolderTreeViewModeScope.TEST_CASE_LIBRARY);
    const folderFilter = getFolderFilterForViewMode(folderId, viewMode);
    // The subfolders list is sorted like "All test cases": Custom order belongs to one folder only
    const sort = (yield call(
      selectTestCaseSortParam,
      viewMode !== FolderTreeViewMode.SUBFOLDERS,
    )) as string;
    const result = (yield call(
      fetch,
      URLS.testCases(
        projectKey,
        addSearchValue(
          {
            ...folderFilter,
            ...buildTestCaseFilterParams(filterPriorities, filterTags, filterRequirements),
            ...buildTestCaseSearchParams(filterSearch),
            offset,
            limit,
            sort,
          },
          'filter.cnt.name',
          testCasesSearchParams,
        ),
      ),
      { signal: controller.signal },
    )) as {
      content: TestCase[];
      page: Page;
    };

    yield put(setTestCasesAction(result));
  } catch {
    yield put(
      showErrorNotification({
        messageId: 'errorOccurredTryAgain',
      }),
    );
  } finally {
    if (yield cancelled()) {
      controller.abort();
    } else {
      yield put(stopLoadingTestCasesAction());
    }
  }
}

// ErrorRS codes: 40430 = NOT_FOUND (a missing test case), 4003 = access denied. Other 404xx
// codes are unrelated errors, so match exact codes.
const NOT_FOUND_OR_FORBIDDEN_CODES = new Set(['40430', '4003']);

const isNotFoundOrForbidden = (error: unknown) =>
  NOT_FOUND_OR_FORBIDDEN_CODES.has(String((error as { errorCode?: number })?.errorCode ?? ''));

function* getTestCaseDetails(action: TestCaseDetailsAction) {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;
    const testCaseDetails = (yield call(
      fetch,
      URLS.testCaseDetails(projectKey, action.payload.testCaseId),
    )) as TestCase;

    yield put({
      type: GET_TEST_CASE_DETAILS_SUCCESS,
      payload: testCaseDetails,
    });
  } catch (error: unknown) {
    yield put({
      type: GET_TEST_CASE_DETAILS_FAILURE,
      error: 'errorOccurredTryAgain',
    });

    if ((error as Error)?.message === ERROR_CANCELED) {
      return;
    }

    const isMissing = isNotFoundOrForbidden(error);
    const currentDetails = (yield select(testCaseDetailsSelector)) as TestCase | undefined;
    const hasCurrentDetails = String(currentDetails?.id) === String(action.payload.testCaseId);

    const page = (yield select(pageSelector)) as string;
    const { payload } = (yield select(locationSelector)) as {
      payload?: { testCasePageRoute?: string };
    };
    // The details page is the library route with a "test-cases/<id>" sub-route (routesMap)
    const isDetailsPage =
      page === TEST_CASE_LIBRARY_PAGE && /test-cases\/\d+/.test(payload?.testCasePageRoute ?? '');

    // Only the details page leaves for the library: it stays for transient errors when the
    // requested test case is already displayed, and leaves when the test case is gone or when only
    // another test case's data could be shown. Other pages (the library list reloads the details
    // after a save) just show the notification.
    if (isDetailsPage && (isMissing || !hasCurrentDetails)) {
      const organizationSlug = (yield select(urlOrganizationSlugSelector)) as string;
      const projectSlug = (yield select(urlProjectSlugSelector)) as string;

      yield put({
        type: TEST_CASE_LIBRARY_PAGE,
        payload: {
          organizationSlug,
          projectSlug,
        },
      });
    }

    if (isMissing) {
      yield put(
        showNotification({
          messageId: 'redirectWarningMessage',
          type: NOTIFICATION_TYPES.WARNING,
          typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.BLACK,
          duration: WARNING_NOTIFICATION_DURATION,
        }),
      );
    } else {
      yield put(
        showErrorNotification({
          message: getApiErrorMessage(error),
          messageId: getApiErrorMessage(error) ? '' : 'errorOccurredTryAgain',
        }),
      );
    }
  }
}

function* getAllTestCases(action: GetAllTestCasesAction): Generator {
  const controller = new AbortController();
  yield put(startLoadingTestCasesAction());

  try {
    const {
      offset,
      limit,
      testCasesSearchParams,
      filterPriorities,
      filterTags,
      filterRequirements,
      filterSearch,
    } = action.payload;
    const projectKey = (yield select(projectKeySelector)) as string;
    const sort = (yield call(selectTestCaseSortParam, false)) as string;
    const result = (yield call(
      fetch,
      URLS.testCases(
        projectKey,
        addSearchValue(
          {
            offset,
            limit,
            ...buildTestCaseFilterParams(filterPriorities, filterTags, filterRequirements),
            ...buildTestCaseSearchParams(filterSearch),
            sort,
          },
          'filter.cnt.name',
          testCasesSearchParams,
        ),
      ),
      { signal: controller.signal },
    )) as {
      content: TestCase[];
      page: Page;
    };
    yield put(setTestCasesAction(result));
  } catch {
    yield put(
      showErrorNotification({
        messageId: 'errorOccurredTryAgain',
      }),
    );
  } finally {
    if (yield cancelled()) {
      controller.abort();
    } else {
      yield put(stopLoadingTestCasesAction());
    }
  }
}

function* getFolders(action: GetFoldersAction) {
  const projectKey = (yield select(projectKeySelector)) as string;
  const areFoldersFetched = (yield select(areFoldersFetchedSelector)) as boolean;
  const isSilent = action.payload?.silent || false;

  //TODO: Folders should only be fetched once
  if (!projectKey || (areFoldersFetched && !isSilent)) {
    return;
  }

  try {
    if (!isSilent) {
      yield put({
        type: FETCH_START,
        payload: { projectKey },
        meta: { namespace: NAMESPACE },
      });
    }

    // The folders slice is reset when another project is loaded: drop (and abort) a fetch that is
    // still running for the previous project so it cannot replace the new project's tree.
    // A refresh of the same project keeps the fetch, so its response restores the reset tree.
    const controller = new AbortController();
    const { allFolders } = (yield race({
      allFolders: call(fetchAllFolders, { projectKey, signal: controller.signal }),
      projectChanged: take(
        (projectAction: { type: string; payload?: { projectKey?: string } }) =>
          projectAction.type === FETCH_PROJECT_SUCCESS &&
          projectAction.payload?.projectKey !== projectKey,
      ),
    })) as { allFolders?: Folder[] };

    if (!allFolders) {
      controller.abort();
      return;
    }

    yield put(
      fetchSuccessAction(NAMESPACE, {
        content: allFolders,
      }),
    );

    yield put(setFoldersFetchedAction());
  } catch (error) {
    yield put(fetchErrorAction(NAMESPACE, error));
    yield put(
      showDefaultErrorNotification({
        message: error instanceof Error ? error.message : undefined,
      }),
    );
  }
}

function* handleFolderCreation(
  folderParams: CreateFolderParams,
  successMessageId: string,
): Generator {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;
    const organizationSlug = (yield select(urlOrganizationSlugSelector)) as string;
    const projectSlug = (yield select(urlProjectSlugSelector)) as string;

    const spinnerTask = (yield fork(
      delayedPut,
      startCreatingFolderAction(),
      SPINNER_DEBOUNCE,
    )) as Task;
    const folder = (yield call(fetch, URLS.testFolders(projectKey), {
      method: 'POST',
      data: {
        name: folderParams.folderName,
        ...(folderParams.parentFolderId ? { parentTestFolderId: folderParams.parentFolderId } : {}),
      },
    })) as Folder;

    yield cancel(spinnerTask);

    yield put(createFoldersSuccessAction({ ...folder, countOfTestCases: 0 }));
    yield put(hideModalAction());

    if (folder.parentFolderId) {
      const folders = (yield select(foldersSelector)) as Folder[];

      yield put(expandFoldersToLevelAction({ folderId: folder.parentFolderId, folders }));
    }

    yield put({
      type: GET_TEST_CASES_BY_FOLDER_ID,
      payload: {
        folderId: folder.id,
        limit: 50,
        offset: 0,
      },
    });
    yield put({
      type: TEST_CASE_LIBRARY_PAGE,
      payload: {
        testCasePageRoute: `folder/${folder.id}`,
        organizationSlug,
        projectSlug,
      },
    });
    yield put(
      showSuccessNotification({
        message: null,
        messageId: successMessageId,
        values: {},
      }),
    );
  } catch (error: unknown) {
    yield put(
      showErrorNotification({
        message: getApiErrorMessage(error),
        messageId: getApiErrorMessage(error) ? '' : 'errorOccurredTryAgain',
        values: {},
      }),
    );
  } finally {
    yield put(stopCreatingFolderAction());
  }
}

function* createFolder(action: CreateFolderAction) {
  yield call(handleFolderCreation, action.payload, 'testCaseFolderCreatedSuccess');
}

/**
 * In the "All test cases within subfolders" mode the list of the selected folder also shows the test
 * cases of its subfolders, so deleting one of them changes the list. Request it again from the first
 * page with the search and filters of the current page, the same way the page requests it.
 */
function* reloadSubfoldersList(folderId: number): Generator {
  const userId = (yield select(userIdSelector)) as string | undefined;

  if (
    getFolderTreeViewMode(userId, FolderTreeViewModeScope.TEST_CASE_LIBRARY) !==
    FolderTreeViewMode.SUBFOLDERS
  ) {
    return;
  }

  const {
    type,
    payload,
    query = {},
  } = (yield select(locationSelector)) as {
    type?: string;
    payload?: { testCasePageRoute?: string };
    query?: Record<string, string | undefined>;
  };

  // The user may have opened another folder or page while the request was in progress: the query
  // of the current route then belongs to another list, so leave that list alone.
  if (type !== TEST_CASE_LIBRARY_PAGE || payload?.testCasePageRoute !== `folder/${folderId}`) {
    return;
  }

  // The list may now end before the current page, so open the first page; the page requests the
  // list again when its offset changes.
  if (Number(query.offset) > 0) {
    yield put({ type: TEST_CASE_LIBRARY_PAGE, payload, query: omit(query, ['offset']) });

    return;
  }

  const page = (yield select(testCasesPageSelector)) as Page | null;

  yield put(
    getTestCaseByFolderIdAction({
      folderId,
      limit: Number(query.limit) || page?.size || TestCasePageDefaultValues.limit,
      offset: TestCasePageDefaultValues.offset,
      testCasesSearchParams: query.testCasesSearchParams,
      filterPriorities: query.filterPriorities,
      filterTags: query.filterTags,
      filterRequirements: query.filterRequirements,
      filterSearch: query.filterSearch,
    }),
  );
}

function* deleteFolder(action: DeleteFolderAction) {
  try {
    yield put(startLoadingFolderAction());
    const projectKey = (yield select(projectKeySelector)) as string;
    const folders = (yield select(foldersSelector)) as Folder[];
    const {
      folder: { id },
      activeFolderId,
      setAllTestCases,
    } = action.payload;
    const deletedFolderIds = getAllFolderIdsToDelete(id, folders);
    const isActiveFolder = id === activeFolderId;

    yield call(fetch, URLS.folder(projectKey, id), {
      method: 'DELETE',
    });

    const isActiveFolderDeleted = isActiveFolder || deletedFolderIds.includes(activeFolderId);
    const isActiveFolderAncestor =
      !isActiveFolderDeleted &&
      Boolean(activeFolderId) &&
      getParentFoldersIds(id, folders).includes(activeFolderId);

    if (isActiveFolderDeleted) {
      yield call(setAllTestCases);
    }

    yield put(deleteFolderSuccessAction({ deletedFolderIds }));

    if (isActiveFolderAncestor) {
      yield call(reloadSubfoldersList, activeFolderId);
    }
    yield put(hideModalAction());
    yield put(
      showSuccessNotification({
        message: null,
        messageId: 'testCaseFolderDeletedSuccess',
        values: {},
      }),
    );
  } catch (error: unknown) {
    yield put(
      showErrorNotification({
        message: getApiErrorMessage(error),
        messageId: getApiErrorMessage(error) ? '' : 'errorOccurredTryAgain',
        values: {},
      }),
    );
  } finally {
    yield put(stopLoadingFolderAction());
  }
}

function* renameFolder(action: RenameFolderAction) {
  try {
    yield put(startLoadingFolderAction());
    const projectKey = (yield select(projectKeySelector)) as string;
    const { folderId, folderName } = action.payload;

    yield call(fetch, URLS.folder(projectKey, folderId), {
      method: 'PATCH',
      data: {
        name: folderName,
      },
    });

    yield put(renameFolderSuccessAction({ folderId, folderName }));
    yield put(hideModalAction());
    yield put(
      showSuccessNotification({
        message: null,
        messageId: 'testCaseFolderRenamedSuccess',
        values: {},
      }),
    );
  } catch (error: unknown) {
    yield put(
      showErrorNotification({
        message: getApiErrorMessage(error),
        messageId: getApiErrorMessage(error) ? '' : 'errorOccurredTryAgain',
        values: {},
      }),
    );
  } finally {
    yield put(stopLoadingFolderAction());
  }
}

function* getFilteredFolders(action: GetFilteredFoldersAction) {
  const projectKey = (yield select(projectKeySelector)) as string;
  const { searchQuery, extraFilters } = action.payload;
  const hasExtraFilters = extraFilters && !isEmpty(extraFilters);

  if (!projectKey || (!searchQuery && !hasExtraFilters)) {
    yield put(setFilteredFoldersAction([]));
    return;
  }

  try {
    yield put(startLoadingFilteredFoldersAction());

    const filters = addSearchValue<Record<string, string | number | string[]>>(
      { ...extraFilters },
      MANUAL_LAUNCH_FOLDER_SEARCH_FILTER_KEY,
      searchQuery,
    );

    const folders = (yield call(fetchAllFolders, {
      projectKey,
      filters,
    })) as Folder[];

    yield put(setFilteredFoldersAction(folders));

    const urlFolderId = (yield select(urlFolderIdSelector)) as string;

    // Nothing matches: the full tree stays with the selected folder (EPMRPP-123508).
    if (urlFolderId && !isEmpty(folders) && !folders.some(({ id }) => id === Number(urlFolderId))) {
      const organizationSlug = (yield select(urlOrganizationSlugSelector)) as string;
      const projectSlug = (yield select(urlProjectSlugSelector)) as string;
      const location = (yield select(locationSelector)) as { query?: Record<string, string> };

      yield put({
        type: TEST_CASE_LIBRARY_PAGE,
        payload: { organizationSlug, projectSlug },
        query: location?.query,
      });
    }
  } catch (error) {
    yield put(setFilteredFoldersAction([]));
    yield put(
      showDefaultErrorNotification({
        message: error instanceof Error ? error.message : undefined,
      }),
    );
  } finally {
    if (!(yield cancelled())) {
      yield put(stopLoadingFilteredFoldersAction());
    }
  }
}

function* watchGetFolders() {
  yield takeEvery(GET_FOLDERS, getFolders);
}

function* watchCreateFolder() {
  yield takeEvery(CREATE_FOLDER, createFolder);
}

function* getTestCases(action: GetTestCasesByFolderIdAction | GetAllTestCasesAction) {
  if (action.type === GET_TEST_CASES_BY_FOLDER_ID) {
    yield call(getTestCasesByFolderId, action);
  } else {
    yield call(getAllTestCases, action);
  }
}

// Both lists write the same testCases slice, so they share one takeLatest channel: switching between
// a folder and "All test cases" cancels the request that is no longer on screen.
function* watchGetTestCases() {
  yield takeLatest([GET_TEST_CASES_BY_FOLDER_ID, GET_ALL_TEST_CASES], getTestCases);
}

function* watchGetTestCaseDetails() {
  yield takeEvery(GET_TEST_CASE_DETAILS, getTestCaseDetails);
}

function* watchGetFilteredFolders() {
  yield takeLatest(GET_FILTERED_FOLDERS, getFilteredFolders);
}

export function* testCaseSagas() {
  yield all([
    watchGetTestCaseDetails(),
    watchGetFolders(),
    watchCreateFolder(),
    watchGetTestCases(),
    watchGetFilteredFolders(),
    takeEvery(DELETE_FOLDER, deleteFolder),
    takeEvery(RENAME_FOLDER, renameFolder),
  ]);
}
