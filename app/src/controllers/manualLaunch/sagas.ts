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

import { Action } from 'redux';
import { takeLatest, takeEvery, call, select, all, put, cancelled } from 'redux-saga/effects';
import { isString, isUndefined } from 'es-toolkit';
import { isEmpty, isNil, isNumber } from 'es-toolkit/compat';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { normalizePrioritiesForExecutionApi } from 'pages/inside/common/testCaseList/filterSidePanel/utils';
import {
  FOLDER_FILTER_KEYS,
  MANUAL_LAUNCH_EXECUTION_FILTER_KEYS,
} from 'pages/inside/common/testCaseList/constants';
import { fetchSuccessAction, fetchErrorAction } from 'controllers/fetch';
import { apiErrorNotificationAction } from 'common/manualLaunches/batchResultNotifications';
import { FETCH_START } from 'controllers/fetch/constants';
import {
  FolderTreeViewModeScope,
  getFolderFilterForViewMode,
  getFolderTreeViewMode,
} from 'common/utils/folderUtils';
import { userIdSelector } from 'controllers/user';
import { AppState } from 'types/store';
import {
  showNotification,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPOGRAPHY_COLOR_TYPES,
  WARNING_NOTIFICATION_DURATION,
  showErrorNotification,
} from 'controllers/notification';
import { projectKeySelector } from 'controllers/project';
import {
  locationSelector,
  pageSelector,
  MANUAL_LAUNCHES_PAGE,
  MANUAL_LAUNCH_DETAILS_PAGE,
  MANUAL_LAUNCH_EXECUTION_PAGE,
} from 'controllers/pages';
import { LocationInfo } from 'controllers/pages/typed-selectors';
import { Launch, UrlsHelper } from 'pages/inside/manualLaunchesPage/types';
import { Page } from 'types/common';

import {
  GET_MANUAL_LAUNCHES,
  GET_MANUAL_LAUNCH,
  GET_MANUAL_LAUNCH_FOLDERS,
  GET_MANUAL_LAUNCH_TEST_CASE_EXECUTIONS,
  GET_MANUAL_LAUNCH_EXECUTION,
  UPDATE_MANUAL_LAUNCH_EXECUTION_STATUS,
  UPDATE_MANUAL_LAUNCH_EXECUTION_COMMENT,
  GET_MANUAL_LAUNCH_FILTERED_FOLDERS,
  MANUAL_LAUNCHES_NAMESPACE,
  ACTIVE_MANUAL_LAUNCH_NAMESPACE,
  MANUAL_LAUNCH_FOLDERS_NAMESPACE,
  MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE,
  ACTIVE_MANUAL_LAUNCH_EXECUTION_NAMESPACE,
  MANUAL_LAUNCH_NAME_FILTER_KEY,
  MANUAL_LAUNCH_STATUS_FILTER_KEY,
  MANUAL_LAUNCH_FOLDER_SEARCH_FILTER_KEY,
  MANUAL_LAUNCH_FOLDER_STATUS_FILTER_KEY,
  MANUAL_LAUNCH_ITEM_STATUS_FILTER_KEY,
  MANUAL_LAUNCH_COMPLETION_FILTER_KEY,
  MANUAL_LAUNCH_RETENTION_POLICY_FILTER_KEY,
  MANUAL_LAUNCH_START_TIME_GT_FILTER_KEY,
  MANUAL_LAUNCH_START_TIME_LT_FILTER_KEY,
  MANUAL_LAUNCH_TEST_PLAN_ID_FILTER_KEY,
  MANUAL_LAUNCH_COMPOSITE_ATTRIBUTE_FILTER_KEY,
  defaultManualLaunchesQueryParams,
  MANUAL_LAUNCHES_SORT_KEY,
  MANUAL_LAUNCHES_DEFAULT_SORT,
  MANUAL_LAUNCH_TO_RUN_STATUS_QUERY_VALUE,
} from './constants';
import {
  formatExecutionStatusForNotification,
  isAttachmentRemoved,
  isLaunchNotFoundApiError,
  isNotFoundApiError,
  mapAttachmentForExecutionCommentPayload,
} from './utils';
import {
  buildGetManualLaunchFoldersParams,
  getManualLaunchDetailsFetchParams,
} from './manualLaunchDetailsFetchParams';
import {
  GetManualLaunchesParams,
  GetManualLaunchParams,
  GetManualLaunchFoldersParams,
  GetManualLaunchTestCaseExecutionsParams,
  GetManualLaunchExecutionParams,
  UpdateManualLaunchExecutionStatusParams,
  UpdateManualLaunchExecutionCommentParams,
  BtsTicket,
  GetManualLaunchFilteredFoldersParams,
  ManualLaunchFoldersResponse,
  ManualLaunchFolder,
  TestCaseExecutionsResponse,
  TestCaseExecution,
} from './types';
import {
  manualLaunchContentSelector,
  activeManualLaunchSelector,
  activeManualLaunchExecutionSelector,
  manualLaunchTestCaseExecutionsSelector,
  isLoadingManualLaunchFoldersSelector,
  isLoadingActiveManualLaunchExecutionSelector,
  isLoadingActiveSelector,
} from './selectors';
import {
  getManualLaunchAction,
  getManualLaunchFoldersAction,
  setManualLaunchFilteredFoldersAction,
  startLoadingManualLaunchFilteredFoldersAction,
  stopLoadingManualLaunchFilteredFoldersAction,
} from './actionCreators';
import { escapeHtml } from 'common/utils/escapeHtml';

interface GetManualLaunchesAction extends Action<typeof GET_MANUAL_LAUNCHES> {
  payload?: GetManualLaunchesParams;
}

export function* getManualLaunches(action: GetManualLaunchesAction): Generator {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;

    yield put({
      type: FETCH_START,
      payload: { projectKey },
      meta: { namespace: MANUAL_LAUNCHES_NAMESPACE },
    });

    const typedURLS = URLS as UrlsHelper;

    const trimmedNameSearch = action.payload?.searchQuery?.trim();

    let params: Record<string, string | number | undefined>;

    if (action.payload) {
      const {
        limit,
        offset,
        filterStatuses,
        filterCompletion,
        filterRetentionPolicy,
        filterStartTimeFrom,
        filterEndTimeTo,
        filterTestPlan,
        filterCompositeAttribute,
      } = action.payload;

      params = {
        limit,
        offset,
        [MANUAL_LAUNCH_NAME_FILTER_KEY]: trimmedNameSearch || undefined,
      };

      if (filterStatuses && !isEmpty(filterStatuses)) {
        params[MANUAL_LAUNCH_ITEM_STATUS_FILTER_KEY] = filterStatuses.join(',');
      }

      if (filterCompletion) {
        params[MANUAL_LAUNCH_COMPLETION_FILTER_KEY] = filterCompletion;
      }

      if (filterRetentionPolicy) {
        params[MANUAL_LAUNCH_RETENTION_POLICY_FILTER_KEY] = filterRetentionPolicy;
      }

      if (isNumber(filterStartTimeFrom)) {
        params[MANUAL_LAUNCH_START_TIME_GT_FILTER_KEY] = filterStartTimeFrom;
      }

      if (isNumber(filterEndTimeTo)) {
        params[MANUAL_LAUNCH_START_TIME_LT_FILTER_KEY] = filterEndTimeTo;
      }

      if (filterTestPlan) {
        params[MANUAL_LAUNCH_TEST_PLAN_ID_FILTER_KEY] = filterTestPlan;
      }

      if (filterCompositeAttribute) {
        params[MANUAL_LAUNCH_COMPOSITE_ATTRIBUTE_FILTER_KEY] = filterCompositeAttribute;
      }
    } else {
      params = { ...defaultManualLaunchesQueryParams };
    }

    params[MANUAL_LAUNCHES_SORT_KEY] = MANUAL_LAUNCHES_DEFAULT_SORT;

    const data = (yield call(
      fetch,
      typedURLS.manualLaunchesListPagination(projectKey, params),
    )) as {
      content: Launch[];
      page: Page;
    };

    yield put(
      fetchSuccessAction(MANUAL_LAUNCHES_NAMESPACE, {
        data,
      }),
    );
  } catch (error) {
    yield put(fetchErrorAction(MANUAL_LAUNCHES_NAMESPACE, error, true));
    yield put(
      showErrorNotification({
        messageId: 'manualLaunchesLoadingFailed',
      }),
    );
  }
}

interface GetManualLaunchAction extends Action<typeof GET_MANUAL_LAUNCH> {
  payload: GetManualLaunchParams;
}

// A launch request answered after the user moved to another launch or project must not
// replace the launch on screen, nor report its errors there.
function* isRequestedLaunchStillShown(
  projectKey: string,
  launchId: string | number,
): Generator<unknown, boolean> {
  const location = (yield select(locationSelector)) as LocationInfo;
  const currentProjectKey = (yield select(projectKeySelector)) as string;

  return (
    currentProjectKey === projectKey && String(location?.payload?.launchId) === String(launchId)
  );
}

function* getManualLaunch(action: GetManualLaunchAction): Generator {
  const projectKey = (yield select(projectKeySelector)) as string;
  const location = (yield select(locationSelector)) as LocationInfo;

  const { launchId, force } = action.payload;

  try {
    const prevLaunchId = location?.prev?.payload?.launchId;
    const currentLaunchId = location?.payload?.launchId;
    const activeManualLaunch = (yield select(activeManualLaunchSelector)) as Launch | null;

    if (force) {
      const data = (yield call(fetch, URLS.manualLaunchById(projectKey, launchId))) as Launch;

      if (!((yield call(isRequestedLaunchStillShown, projectKey, launchId)) as boolean)) {
        return;
      }

      yield put(fetchSuccessAction(ACTIVE_MANUAL_LAUNCH_NAMESPACE, data));
    } else if (
      !prevLaunchId ||
      String(prevLaunchId) !== String(currentLaunchId) ||
      !activeManualLaunch ||
      String(activeManualLaunch.id) !== String(launchId)
    ) {
      const fetchedLaunches = (yield select(manualLaunchContentSelector)) as Launch[] | null;
      const launchFromList = fetchedLaunches?.find((launch) => launch.id === Number(launchId));

      if (launchFromList) {
        yield put(fetchSuccessAction(ACTIVE_MANUAL_LAUNCH_NAMESPACE, launchFromList));
      } else {
        yield put({
          type: FETCH_START,
          payload: { projectKey },
          meta: { namespace: ACTIVE_MANUAL_LAUNCH_NAMESPACE },
        });

        const data = (yield call(fetch, URLS.manualLaunchById(projectKey, launchId))) as Launch;

        yield put(fetchSuccessAction(ACTIVE_MANUAL_LAUNCH_NAMESPACE, data));
      }
    }
  } catch (error) {
    if (force && !((yield call(isRequestedLaunchStillShown, projectKey, launchId)) as boolean)) {
      // The user has left this launch: a late failure must neither toast nor redirect.
      return;
    }

    const isNotFound = isNotFoundApiError(error);

    // A forced reload that cancelled a first load that never finished must stop that loader:
    // it then fails like the first load would have (inline error with retry, no toast).
    const isFirstLoadPending = (yield select(isLoadingActiveSelector)) as boolean;

    if (force && !isNotFound && !isFirstLoadPending) {
      // Keep the launch on screen: only the in-place reload failed.
      yield put(apiErrorNotificationAction(error));
      return;
    }

    yield put(fetchErrorAction(ACTIVE_MANUAL_LAUNCH_NAMESPACE, error, true));

    if (!isNotFound) {
      // Not a missing launch: the page shows the error with a retry instead of leaving it.
      return;
    }

    yield put(
      showNotification({
        messageId: 'manualLaunchRedirectWarningMessage',
        type: NOTIFICATION_TYPES.WARNING,
        typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.BLACK,
        duration: WARNING_NOTIFICATION_DURATION,
      }),
    );

    yield put({
      type: MANUAL_LAUNCHES_PAGE,
      payload: {
        organizationSlug: location.payload.organizationSlug,
        projectSlug: location.payload.projectSlug,
      },
    });
  }
}

interface GetManualLaunchFoldersAction extends Action<typeof GET_MANUAL_LAUNCH_FOLDERS> {
  payload: GetManualLaunchFoldersParams;
}

const MANUAL_LAUNCH_FOLDERS_PAGE_SIZE = 100;

function* getManualLaunchFolders(action: GetManualLaunchFoldersAction): Generator {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;
    const { launchId, filterPriorities, filterTags, statusFilter, silent } = action.payload;

    if (!silent) {
      yield put({
        type: FETCH_START,
        payload: { projectKey },
        meta: { namespace: MANUAL_LAUNCH_FOLDERS_NAMESPACE },
      });
    }

    const typedURLS = URLS as UrlsHelper;
    const params: Record<string, string | number> = {};

    const normalizedFolderPriorities = normalizePrioritiesForExecutionApi(filterPriorities);

    if (normalizedFolderPriorities) {
      params[FOLDER_FILTER_KEYS.priority] = normalizedFolderPriorities;
    }

    if (filterTags) {
      params[FOLDER_FILTER_KEYS.attributeKey] = filterTags;
    }

    if (statusFilter) {
      params[MANUAL_LAUNCH_FOLDER_STATUS_FILTER_KEY] = statusFilter;
    }

    // The folder tree needs every folder of the launch: page through all of them.
    const content: ManualLaunchFolder[] = [];
    let data: ManualLaunchFoldersResponse;
    let offset = 0;

    do {
      data = (yield call(
        fetch,
        typedURLS.manualLaunchFolders(projectKey, launchId, {
          ...params,
          offset,
          limit: MANUAL_LAUNCH_FOLDERS_PAGE_SIZE,
        }),
      )) as ManualLaunchFoldersResponse;

      content.push(...(data?.content ?? []));
      offset += MANUAL_LAUNCH_FOLDERS_PAGE_SIZE;
    } while (!isEmpty(data?.content) && offset < (data?.page?.totalElements ?? 0));

    yield put(
      fetchSuccessAction(MANUAL_LAUNCH_FOLDERS_NAMESPACE, {
        data: { ...data, content },
      }),
    );
  } catch (error) {
    if (action.payload.silent) {
      // A background refresh must not empty the tree the user is looking at. If it cancelled a
      // first load that never finished, stop that loader instead.
      if (yield select(isLoadingManualLaunchFoldersSelector)) {
        yield put(fetchErrorAction(MANUAL_LAUNCH_FOLDERS_NAMESPACE, error, true));
      }

      return;
    }

    // Silent: the saga shows its own toast; the generic FETCH_ERROR handler would add a second.
    yield put(fetchErrorAction(MANUAL_LAUNCH_FOLDERS_NAMESPACE, error, true));

    // A missing launch is reported once, by the launch request's redirect notice.
    if (!isNotFoundApiError(error)) {
      yield put(
        showErrorNotification({
          messageId: 'errorOccurredTryAgain',
        }),
      );
    }
  }
}

interface GetManualLaunchTestCaseExecutionsAction extends Action<
  typeof GET_MANUAL_LAUNCH_TEST_CASE_EXECUTIONS
> {
  payload: GetManualLaunchTestCaseExecutionsParams;
}

/**
 * Folder filter of the executions list: the folder only, or in the "All test cases within
 * subfolders" view mode the folder and all its subfolders (the server finds the subfolders).
 */
function* getExecutionFolderFilter(
  launchId: string | number,
  folderId: string | number,
): Generator<unknown, Record<string, string | number>, unknown> {
  const userId = (yield select(userIdSelector)) as string | undefined;
  const viewMode = getFolderTreeViewMode(userId, FolderTreeViewModeScope.MANUAL_LAUNCH, launchId);

  return getFolderFilterForViewMode(folderId, viewMode);
}

function* getManualLaunchTestCaseExecutions(
  action: GetManualLaunchTestCaseExecutionsAction,
): Generator {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;
    const {
      launchId,
      offset,
      limit,
      folderId,
      searchQuery,
      statusFilter,
      filterPriorities,
      filterTags,
    } = action.payload;

    yield put({
      type: FETCH_START,
      payload: { projectKey },
      meta: { namespace: MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE },
    });

    const typedURLS = URLS as UrlsHelper;
    const params: Record<string, string | number> = {
      offset,
      limit,
    };

    const normalizedExecutionPriorities = normalizePrioritiesForExecutionApi(filterPriorities);

    if (normalizedExecutionPriorities) {
      params[MANUAL_LAUNCH_EXECUTION_FILTER_KEYS.priority] = normalizedExecutionPriorities;
    }

    if (filterTags) {
      params[MANUAL_LAUNCH_EXECUTION_FILTER_KEYS.attributeKey] = filterTags;
    }

    if (!isNil(folderId)) {
      const folderFilter = (yield call(getExecutionFolderFilter, launchId, folderId)) as Record<
        string,
        string | number
      >;

      Object.assign(params, folderFilter);
    }

    const trimmedSearch = searchQuery?.trim();

    if (trimmedSearch) {
      params[MANUAL_LAUNCH_NAME_FILTER_KEY] = trimmedSearch;
    }

    if (statusFilter) {
      params[MANUAL_LAUNCH_STATUS_FILTER_KEY] = statusFilter;
    }

    const data = (yield call(
      fetch,
      typedURLS.manualLaunchTestCaseExecutions(projectKey, launchId, params),
    )) as TestCaseExecutionsResponse;

    yield put(
      fetchSuccessAction(MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE, {
        data,
      }),
    );
  } catch (error) {
    // Silent: the saga shows its own toast; the generic FETCH_ERROR handler would add a second.
    yield put(fetchErrorAction(MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE, error, true));

    // A missing launch is reported once, by the launch request's redirect notice.
    if (!isNotFoundApiError(error)) {
      yield put(
        showErrorNotification({
          messageId: 'errorOccurredTryAgain',
        }),
      );
    }
  }
}

interface GetManualLaunchExecutionAction extends Action<typeof GET_MANUAL_LAUNCH_EXECUTION> {
  payload: GetManualLaunchExecutionParams;
}

function* getManualLaunchExecution(action: GetManualLaunchExecutionAction): Generator {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;
    const { launchId, executionId, silent } = action.payload;

    if (!silent) {
      yield put({
        type: FETCH_START,
        payload: { projectKey },
        meta: { namespace: ACTIVE_MANUAL_LAUNCH_EXECUTION_NAMESPACE },
      });
    }

    const order = getExecutionMutationOrder(executionId);
    const mutationsFinishedBefore = order.finished;
    const typedURLS = URLS as UrlsHelper;
    const data = (yield call(
      fetch,
      typedURLS.manualLaunchExecutionById(projectKey, launchId, executionId),
    )) as TestCaseExecution;

    // A status or comment change finished while this background reload was in flight: the
    // reload may hold the state from before it, and the store already has the newer one.
    if (silent && data && order.finished !== mutationsFinishedBefore) {
      return;
    }

    if (data) {
      yield put(fetchSuccessAction(ACTIVE_MANUAL_LAUNCH_EXECUTION_NAMESPACE, data));
    } else {
      yield put(
        fetchErrorAction(
          ACTIVE_MANUAL_LAUNCH_EXECUTION_NAMESPACE,
          new Error('Execution not found'),
          true,
        ),
      );
      yield put(
        showErrorNotification({
          messageId: 'errorOccurredTryAgain',
        }),
      );
    }
  } catch (error) {
    // A background refresh that fails for a transient reason must not clear the execution the
    // user is looking at. It still ends a first load it cancelled, and a missing execution is
    // still reported as missing.
    const keepsShownExecution =
      action.payload.silent &&
      !isNotFoundApiError(error) &&
      !(yield select(isLoadingActiveManualLaunchExecutionSelector));

    if (!keepsShownExecution) {
      yield put(
        fetchErrorAction(
          ACTIVE_MANUAL_LAUNCH_EXECUTION_NAMESPACE,
          error instanceof Error ? error : new Error(String(error)),
          true,
        ),
      );
    }

    // A missing launch is reported once, by the launch request's redirect notice.
    if (!isLaunchNotFoundApiError(error)) {
      yield put(
        showErrorNotification({
          messageId: 'errorOccurredTryAgain',
        }),
      );
      return;
    }

    // The launch was taken from the store or the list without a request, so nothing reported it
    // missing yet: a forced reload does, with the redirect notice.
    const { launchId } = action.payload;
    const activeManualLaunch = (yield select(activeManualLaunchSelector)) as Launch | null;

    if (activeManualLaunch && String(activeManualLaunch.id) === String(launchId)) {
      yield put(getManualLaunchAction({ launchId, force: true }));
    }
  }
}

interface GetManualLaunchFilteredFoldersAction extends Action<
  typeof GET_MANUAL_LAUNCH_FILTERED_FOLDERS
> {
  payload: GetManualLaunchFilteredFoldersParams;
}

function* getManualLaunchFilteredFolders(action: GetManualLaunchFilteredFoldersAction): Generator {
  const projectKey = (yield select(projectKeySelector)) as string;
  const { launchId, searchQuery, filterPriorities, filterTags, statusFilter } = action.payload;

  if (!projectKey || !searchQuery) {
    yield put(setManualLaunchFilteredFoldersAction([]));
    return;
  }

  try {
    yield put(startLoadingManualLaunchFilteredFoldersAction());

    const typedURLS = URLS as UrlsHelper;
    const allFolders: ManualLaunchFolder[] = [];
    const limit = 100;
    let offset = 0;
    let totalElements = Infinity;

    while (offset < totalElements) {
      const folderListParams: Record<string, string | number> = {
        offset,
        limit,
        [MANUAL_LAUNCH_FOLDER_SEARCH_FILTER_KEY]: searchQuery,
      };

      const normalizedFolderPriorities = normalizePrioritiesForExecutionApi(filterPriorities);

      if (normalizedFolderPriorities) {
        folderListParams[FOLDER_FILTER_KEYS.priority] = normalizedFolderPriorities;
      }

      if (filterTags) {
        folderListParams[FOLDER_FILTER_KEYS.attributeKey] = filterTags;
      }

      if (statusFilter) {
        folderListParams[MANUAL_LAUNCH_FOLDER_STATUS_FILTER_KEY] = statusFilter;
      }

      const response = (yield call(
        fetch,
        typedURLS.manualLaunchFolders(projectKey, launchId, folderListParams),
      )) as ManualLaunchFoldersResponse;

      allFolders.push(...response.content);
      totalElements = response.page.totalElements;
      offset += limit;
    }

    yield put(setManualLaunchFilteredFoldersAction(allFolders));
  } catch {
    yield put(setManualLaunchFilteredFoldersAction([]));
    yield put(
      showErrorNotification({
        messageId: 'errorOccurredTryAgain',
      }),
    );
  } finally {
    if (!(yield cancelled())) {
      yield put(stopLoadingManualLaunchFilteredFoldersAction());
    }
  }
}

function* watchGetManualLaunches() {
  yield takeLatest(GET_MANUAL_LAUNCHES, getManualLaunches);
}

function* watchGetManualLaunch() {
  yield takeLatest(GET_MANUAL_LAUNCH, getManualLaunch);
}

function* watchGetManualLaunchFolders() {
  yield takeLatest(GET_MANUAL_LAUNCH_FOLDERS, getManualLaunchFolders);
}

function* watchGetManualLaunchTestCaseExecutions() {
  yield takeLatest(GET_MANUAL_LAUNCH_TEST_CASE_EXECUTIONS, getManualLaunchTestCaseExecutions);
}

function* watchGetManualLaunchExecution() {
  yield takeLatest(GET_MANUAL_LAUNCH_EXECUTION, getManualLaunchExecution);
}

interface UpdateManualLaunchExecutionStatusAction extends Action<
  typeof UPDATE_MANUAL_LAUNCH_EXECUTION_STATUS
> {
  payload: UpdateManualLaunchExecutionStatusParams;
}

type UploadedAttachmentPayload = {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
};

interface UploadAttachmentsResult {
  attachments: UploadedAttachmentPayload[];
  failureCount: number;
}

function* uploadAttachments(projectKey: string, attachments?: File[]): Generator {
  const uploadedAttachments: UploadedAttachmentPayload[] = [];
  let failureCount = 0;

  if (!attachments || attachments.length === 0) {
    return { attachments: uploadedAttachments, failureCount: 0 };
  }

  for (const file of attachments) {
    try {
      const formData = new FormData();
      formData.append('file', file, file.name);

      const uploadResponse = (yield call(fetch, URLS.tmsAttachmentUpload(projectKey), {
        method: 'POST',
        data: formData,
      })) as { id: string };

      uploadedAttachments.push({
        id: uploadResponse.id,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      });
    } catch {
      failureCount += 1;
      yield put(
        showNotification({
          messageId: 'ExecutionStatusConfirmModal.attachmentUploadFailed',
          type: NOTIFICATION_TYPES.ERROR,
          typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.WHITE,
          duration: WARNING_NOTIFICATION_DURATION,
          values: { fileName: escapeHtml(file.name) },
        }),
      );
    }
  }

  return { attachments: uploadedAttachments, failureCount };
}

// Mutations of one execution can overlap (Run Test, then Change Status before the first PATCH
// returns). They are numbered in the order they start: a response is shown only when no later
// mutation of the same execution was shown already, and a background reload of the execution
// that started before a mutation finished is not shown at all. Different executions stay
// independent.
interface ExecutionMutationOrder {
  started: number;
  shown: number;
  finished: number;
}

const executionMutationOrders = new Map<string, ExecutionMutationOrder>();

const getExecutionMutationOrder = (executionId: string | number): ExecutionMutationOrder => {
  const key = String(executionId);
  let order = executionMutationOrders.get(key);

  if (!order) {
    order = { started: 0, shown: 0, finished: 0 };
    executionMutationOrders.set(key, order);
  }

  return order;
};

function* patchManualLaunchExecutionAndSyncList(
  projectKey: string,
  launchId: string | number,
  executionId: string | number,
  requestData: unknown,
): Generator {
  const order = getExecutionMutationOrder(executionId);
  order.started += 1;
  const mutationNumber = order.started;

  const data = (yield call(
    fetch,
    URLS.manualLaunchExecutionById(projectKey, launchId, executionId),
    {
      method: 'PATCH',
      data: requestData,
    },
  )) as TestCaseExecution;

  order.finished += 1;

  // A later mutation of this execution already answered: this older result must not replace it.
  if (mutationNumber < order.shown) {
    return data;
  }

  order.shown = mutationNumber;

  // Mutations run concurrently: one that finishes after the user opened another execution
  // must not replace the execution page with the old one.
  const location = (yield select(locationSelector)) as LocationInfo;
  const isOtherExecutionPageShown =
    location?.type === MANUAL_LAUNCH_EXECUTION_PAGE &&
    (String(location.payload?.launchId) !== String(launchId) ||
      String(location.payload?.executionId) !== String(executionId));

  if (!isOtherExecutionPageShown) {
    yield put(fetchSuccessAction(ACTIVE_MANUAL_LAUNCH_EXECUTION_NAMESPACE, data));
  }

  const executionsState = (yield select(
    (state: AppState) => state.manualLaunchTestCaseExecutions?.data,
  )) as { content: TestCaseExecution[]; page: Page } | null;

  // The list on screen belongs to the launch in the route: a mutation finished after switching
  // launches leaves that list alone.
  const shownLaunchId = location?.payload?.launchId;
  const isOtherLaunchListShown =
    shownLaunchId !== undefined && String(shownLaunchId) !== String(launchId);

  if (executionsState?.content && !isOtherLaunchListShown) {
    const updatedContent = executionsState.content.map((exec) =>
      exec.id === data.id ? data : exec,
    );

    yield put(
      fetchSuccessAction(MANUAL_LAUNCH_TEST_CASE_EXECUTIONS_NAMESPACE, {
        data: {
          content: updatedContent,
          page: executionsState.page,
        },
      }),
    );
  }

  return data;
}

type ManualLaunchStatusPatchBody = {
  status: string;
  btsTickets?: BtsTicket[];
  executionComment?: {
    comment?: string;
    attachments?: Array<{ id: string; fileName: string; fileType: string; fileSize: number }>;
  };
};

function applyToRunCommentClearIfNeeded(
  requestData: ManualLaunchStatusPatchBody,
  clearExecutionCommentAndBts?: boolean,
): void {
  if (!clearExecutionCommentAndBts) {
    return;
  }

  requestData.executionComment = {};
  requestData.btsTickets = [];
}

function mergeNonToRunExecutionComment(
  requestData: ManualLaunchStatusPatchBody,
  params: {
    trimmedComment: string;
    preserveExistingCommentIfFormSkipped?: boolean;
    currentExecution: TestCaseExecution | null;
    uploadedAttachments: UploadedAttachmentPayload[];
    removedServerAttachmentIds?: Array<string | number>;
    hasNewAttachments: boolean;
  },
): void {
  let commentForRequest = params.trimmedComment;
  const savedComment = params.currentExecution?.executionComment?.comment;

  if (
    params.preserveExistingCommentIfFormSkipped &&
    isEmpty(params.trimmedComment) &&
    isString(savedComment) &&
    !isEmpty(savedComment)
  ) {
    commentForRequest = savedComment;
  }

  requestData.executionComment = {
    comment: commentForRequest,
  };

  const { removedServerAttachmentIds, uploadedAttachments, hasNewAttachments, currentExecution } =
    params;

  if (removedServerAttachmentIds !== undefined) {
    const keptServer = (currentExecution?.executionComment?.attachments ?? []).filter(
      (a) => !isAttachmentRemoved(a.id, removedServerAttachmentIds),
    );
    requestData.executionComment.attachments = [
      ...keptServer.map(mapAttachmentForExecutionCommentPayload),
      ...uploadedAttachments,
    ];
  } else if (hasNewAttachments) {
    requestData.executionComment.attachments = uploadedAttachments;
  }

  const existingBts = currentExecution?.btsTickets;
  if (!isUndefined(existingBts) && existingBts.length > 0) {
    requestData.btsTickets = existingBts;
  }
}

// A status change moves the launch statistics and the folder counters: reload both in place
// while the details page of that launch is shown. On the execution page only the launch is
// reloaded, because going back to the details page reuses the stored launch.
function* reloadManualLaunchStatistics(projectKey: string, launchId: string | number): Generator {
  const page = (yield select(pageSelector)) as string;

  if (page !== MANUAL_LAUNCH_DETAILS_PAGE && page !== MANUAL_LAUNCH_EXECUTION_PAGE) {
    return;
  }

  const location = (yield select(locationSelector)) as LocationInfo;
  const currentProjectKey = (yield select(projectKeySelector)) as string;

  if (
    String(location?.payload?.launchId) !== String(launchId) ||
    currentProjectKey !== projectKey
  ) {
    return;
  }

  yield put(getManualLaunchAction({ launchId, force: true }));

  if (page === MANUAL_LAUNCH_EXECUTION_PAGE) {
    return;
  }

  const state = (yield select()) as AppState;

  yield put(
    getManualLaunchFoldersAction({
      ...buildGetManualLaunchFoldersParams(getManualLaunchDetailsFetchParams(state), launchId),
      silent: true,
    }),
  );
}

function* updateManualLaunchExecutionStatus(
  action: UpdateManualLaunchExecutionStatusAction,
): Generator {
  const {
    projectKey,
    launchId,
    executionId,
    status,
    comment,
    attachments,
    clearExecutionCommentAndBts,
    preserveExistingCommentIfFormSkipped,
    onSuccess,
    onFinally,
    removedServerAttachmentIds,
  } = action.payload;

  try {
    const statusUpper = status.toUpperCase();

    const requestData: ManualLaunchStatusPatchBody = {
      status: statusUpper,
    };

    const { attachments: uploadedAttachments, failureCount: attachmentUploadFailures } =
      (yield call(uploadAttachments, projectKey, attachments)) as UploadAttachmentsResult;

    if (attachmentUploadFailures > 0) {
      yield put(
        showErrorNotification({
          messageId: 'errorOccurredTryAgain',
        }),
      );
      return;
    }

    const trimmedComment = isString(comment) ? comment.trim() : '';
    const hasNewAttachments = !isEmpty(uploadedAttachments);

    // Play and Run Test send no comment data: the PATCH then changes only the status. An
    // executionComment with an empty comment would overwrite the saved comment on the server.
    const isStatusOnlyChange =
      isUndefined(comment) && isEmpty(attachments) && isUndefined(removedServerAttachmentIds);

    if (statusUpper === MANUAL_LAUNCH_TO_RUN_STATUS_QUERY_VALUE) {
      applyToRunCommentClearIfNeeded(requestData, clearExecutionCommentAndBts);
    } else if (!isStatusOnlyChange) {
      const activeExecution = (yield select(
        activeManualLaunchExecutionSelector,
      )) as TestCaseExecution | null;
      // The active-execution store may hold another execution (the launch page side panel does
      // not load into it): take the comment and BTS tickets of the target one from the list.
      const currentExecution =
        activeExecution && String(activeExecution.id) === String(executionId)
          ? activeExecution
          : (((yield select(manualLaunchTestCaseExecutionsSelector)) as TestCaseExecution[]).find(
              (execution) => String(execution.id) === String(executionId),
            ) ?? null);

      mergeNonToRunExecutionComment(requestData, {
        trimmedComment,
        preserveExistingCommentIfFormSkipped,
        currentExecution,
        uploadedAttachments,
        removedServerAttachmentIds,
        hasNewAttachments,
      });
    }

    yield call(
      patchManualLaunchExecutionAndSyncList,
      projectKey,
      launchId,
      executionId,
      requestData,
    );

    yield call(reloadManualLaunchStatistics, projectKey, launchId);

    yield put(
      showNotification({
        messageId: 'executionStatusUpdated',
        type: NOTIFICATION_TYPES.SUCCESS,
        typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.WHITE,
        duration: WARNING_NOTIFICATION_DURATION,
        values: { status: formatExecutionStatusForNotification(statusUpper) },
      }),
    );

    if (onSuccess) {
      onSuccess();
    }
  } catch {
    yield put(
      showErrorNotification({
        messageId: 'errorOccurredTryAgain',
      }),
    );
  } finally {
    if (onFinally) {
      onFinally();
    }
  }
}

interface UpdateManualLaunchExecutionCommentAction extends Action<
  typeof UPDATE_MANUAL_LAUNCH_EXECUTION_COMMENT
> {
  payload: UpdateManualLaunchExecutionCommentParams;
}

function* updateManualLaunchExecutionComment(
  action: UpdateManualLaunchExecutionCommentAction,
): Generator {
  const {
    projectKey,
    launchId,
    executionId,
    executionStatus,
    comment,
    existingAttachments,
    newFiles,
    removedAttachmentIds,
    btsTickets,
    onSuccess,
    onFinally,
  } = action.payload;

  try {
    const keptExisting = existingAttachments.filter(
      (a) => !isAttachmentRemoved(a.id, removedAttachmentIds),
    );

    const { attachments: uploadedAttachments, failureCount: attachmentUploadFailures } =
      (yield call(uploadAttachments, projectKey, newFiles)) as UploadAttachmentsResult;

    if (attachmentUploadFailures > 0) {
      yield put(
        showErrorNotification({
          messageId: 'errorOccurredTryAgain',
        }),
      );
      return;
    }

    const attachmentPayload = [
      ...keptExisting.map(mapAttachmentForExecutionCommentPayload),
      ...uploadedAttachments,
    ];

    const trimmedComment = isString(comment) ? comment.trim() : '';

    const executionComment: {
      comment: string;
      attachments: Array<{
        id: string;
        fileName: string;
        fileType: string;
        fileSize: number;
      }>;
      btsTickets?: BtsTicket[];
    } = {
      comment: trimmedComment,
      attachments: attachmentPayload,
    };

    if (!isUndefined(btsTickets)) {
      executionComment.btsTickets = btsTickets;
    }

    const requestData = {
      status: executionStatus,
      executionComment,
    };

    yield call(
      patchManualLaunchExecutionAndSyncList,
      projectKey,
      launchId,
      executionId,
      requestData,
    );

    yield put(
      showNotification({
        messageId: 'executionCommentSaved',
        type: NOTIFICATION_TYPES.SUCCESS,
        typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.WHITE,
        duration: WARNING_NOTIFICATION_DURATION,
      }),
    );

    if (onSuccess) {
      onSuccess();
    }
  } catch {
    yield put(
      showErrorNotification({
        messageId: 'errorOccurredTryAgain',
      }),
    );
  } finally {
    if (onFinally) {
      onFinally();
    }
  }
}

// Mutations must not cancel each other: a cancelled saga would skip the list sync, the
// callbacks and the toast although its PATCH already reached the server.
function* watchUpdateManualLaunchExecutionStatus() {
  yield takeEvery(UPDATE_MANUAL_LAUNCH_EXECUTION_STATUS, updateManualLaunchExecutionStatus);
}

function* watchUpdateManualLaunchExecutionComment() {
  yield takeEvery(UPDATE_MANUAL_LAUNCH_EXECUTION_COMMENT, updateManualLaunchExecutionComment);
}

function* watchGetManualLaunchFilteredFolders() {
  yield takeLatest(GET_MANUAL_LAUNCH_FILTERED_FOLDERS, getManualLaunchFilteredFolders);
}

export function* manualLaunchesSagas() {
  yield all([
    watchGetManualLaunches(),
    watchGetManualLaunch(),
    watchGetManualLaunchFolders(),
    watchGetManualLaunchTestCaseExecutions(),
    watchGetManualLaunchExecution(),
    watchUpdateManualLaunchExecutionStatus(),
    watchUpdateManualLaunchExecutionComment(),
    watchGetManualLaunchFilteredFolders(),
  ]);
}
