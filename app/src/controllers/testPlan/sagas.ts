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
import { takeLatest, takeEvery, call, select, all, put } from 'redux-saga/effects';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { getApiErrorMessage } from 'common/utils/apiResponse';
import { fetchSuccessAction, fetchErrorAction } from 'controllers/fetch';
import { FETCH_START } from 'controllers/fetch/constants';
import {
  showNotification,
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPOGRAPHY_COLOR_TYPES,
  WARNING_NOTIFICATION_DURATION,
  showErrorNotification,
} from 'controllers/notification';
import { projectKeySelector } from 'controllers/project';
import { locationSelector, PROJECT_MILESTONES_PAGE } from 'controllers/pages';
import { LocationInfo } from 'controllers/pages/typed-selectors';
import { LOGOUT } from 'controllers/auth';
import { userIdSelector } from 'controllers/user';
import {
  FolderTreeViewModeScope,
  getFolderFilterForViewMode,
  getFolderTreeViewMode,
} from 'common/utils/folderUtils';
import type { Folder } from 'controllers/testCase/types';

import {
  GET_TEST_PLANS,
  GET_TEST_PLAN,
  TEST_PLANS_NAMESPACE,
  defaultQueryParams,
  ACTIVE_TEST_PLAN_NAMESPACE,
  TEST_PLAN_FOLDERS_NAMESPACE,
  TEST_PLAN_TEST_CASES_NAMESPACE,
  defaultTestPlanTestCasesQueryParams,
} from './constants';
import { GetTestPlansParams, GetTestPlanParams } from './actionCreators';
import { activeTestPlanSelector } from './selectors';
import { buildTestPlanTestCasesFilterParams } from './fetchParams';
import { fetchAllTestPlanFolders } from './utils/fetchAllTestPlanFolders';
import type { TestPlanDto, TestPlanTestCaseDto } from './types';
import { Page } from '../../types/common';

let abortController: AbortController | undefined;
// Id of the plan whose forced reload has not stored the plan header and folders yet. takeLatest can
// cancel that reload for a newer request; the next request for the same plan then reloads them.
let pendingForcedReloadPlanId: string | undefined;

interface GetTestPlansAction extends Action<typeof GET_TEST_PLANS> {
  payload?: GetTestPlansParams;
}

interface GetTestPlanAction extends Action<typeof GET_TEST_PLAN> {
  payload: GetTestPlanParams;
}

function* getTestPlans(action: GetTestPlansAction): Generator {
  try {
    const projectKey = (yield select(projectKeySelector)) as string;

    yield put({
      type: FETCH_START,
      payload: { projectKey },
      meta: { namespace: TEST_PLANS_NAMESPACE },
    });

    const params = action.payload
      ? {
          limit: action.payload.limit,
          offset: action.payload.offset,
          sortBy: defaultQueryParams.sortBy,
        }
      : defaultQueryParams;
    const data = (yield call(fetch, URLS.testPlan(projectKey, params))) as {
      content: TestPlanDto[];
      page: Page;
    };

    yield put(
      fetchSuccessAction(TEST_PLANS_NAMESPACE, {
        data,
      }),
    );
  } catch (error) {
    yield put(fetchErrorAction(TEST_PLANS_NAMESPACE, error));
    yield put(
      showErrorNotification({
        messageId: 'testPlanLoadingFailed',
      }),
    );
  }
}

/**
 * Folder filter of the test case list. In the "All test cases within subfolders" view mode the list
 * shows the folder and all its subfolders, as the plan tree shows them.
 */
function* getTestPlanFolderFilter(
  testPlanId: string | number,
  folderId: string | number,
): Generator<unknown, Record<string, string | number>, unknown> {
  const userId = (yield select(userIdSelector)) as string | undefined;
  const viewMode = getFolderTreeViewMode(userId, FolderTreeViewModeScope.TEST_PLAN, testPlanId);

  return getFolderFilterForViewMode(folderId, viewMode);
}

// The API answers a missing test plan with the generic NOT_FOUND (40430). Other 404xx codes
// (e.g. 40412 "unable to create widget") are unrelated, so match the exact code.
const isNotFoundError = (error: unknown): boolean => {
  const errorCode = (error as { errorCode?: unknown } | null)?.errorCode;

  return (
    (typeof errorCode === 'number' || typeof errorCode === 'string') &&
    String(errorCode) === '40430'
  );
};

export function* getTestPlan(action: GetTestPlanAction): Generator {
  const controller = new AbortController();
  abortController?.abort();
  abortController = controller;

  const projectKey = (yield select(projectKeySelector)) as string;
  const location = (yield select(locationSelector)) as LocationInfo;
  const { testPlanId, offset, limit, testCasesSearchParams, testCasesOnly } = action.payload;
  const params: Record<string, string | number | undefined> = {
    limit: limit || defaultTestPlanTestCasesQueryParams.limit,
    offset: offset || defaultTestPlanTestCasesQueryParams.offset,
    ...buildTestPlanTestCasesFilterParams({ testCasesSearchParams }),
  };

  let keepShownPlan = false;
  const forceReloadPlan =
    Boolean(action.payload.forceReloadPlan) || pendingForcedReloadPlanId === String(testPlanId);

  pendingForcedReloadPlanId = forceReloadPlan ? String(testPlanId) : undefined;

  try {
    const isPlanChanged =
      String(location?.prev?.payload?.testPlanId) !== String(location?.payload?.testPlanId);

    // A list-only reload (e.g. after the tree view mode changes) skips the plan, unless a forced
    // reload of the plan is requested or still pending.
    if (forceReloadPlan || (!testCasesOnly && isPlanChanged)) {
      // A forced reload refreshes the shown plan in place: the full-page loader would unmount the
      // page, including the open library side panel. It is shown only when the requested plan is not
      // the one already shown.
      const activePlan = (yield select(activeTestPlanSelector)) as TestPlanDto | null;
      const hasActivePlan = Boolean(activePlan) && String(activePlan.id) === String(testPlanId);
      const showLoader = forceReloadPlan ? !hasActivePlan : isPlanChanged;

      keepShownPlan = forceReloadPlan && hasActivePlan;

      if (showLoader) {
        yield put({
          type: FETCH_START,
          payload: { projectKey },
          meta: { namespace: ACTIVE_TEST_PLAN_NAMESPACE },
        });
      }

      const data = (yield call(fetch, URLS.testPlanById(projectKey, testPlanId), {
        signal: controller.signal,
      })) as TestPlanDto;
      const planFolders = (yield call(fetchAllTestPlanFolders, {
        projectKey,
        testPlanId,
        signal: controller.signal,
      })) as Folder[];

      yield put(fetchSuccessAction(ACTIVE_TEST_PLAN_NAMESPACE, data));
      yield put(fetchSuccessAction(TEST_PLAN_FOLDERS_NAMESPACE, { content: planFolders }));
    }

    pendingForcedReloadPlanId = undefined;
  } catch (error) {
    const isCancellation = error instanceof Error && error.message === 'REQUEST_CANCELED';

    if (!isCancellation) {
      pendingForcedReloadPlanId = undefined;

      const isNotFound = isNotFoundError(error);

      // A failed forced reload keeps the plan that is already shown; the error reducer would clear it.
      if (isNotFound || !keepShownPlan) {
        yield put(fetchErrorAction(ACTIVE_TEST_PLAN_NAMESPACE, error, true));
      }

      if (isNotFound) {
        yield put(
          showNotification({
            messageId: 'testPlanRedirectWarningMessage',
            type: NOTIFICATION_TYPES.WARNING,
            typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.BLACK,
            duration: WARNING_NOTIFICATION_DURATION,
          }),
        );
        yield put({
          type: PROJECT_MILESTONES_PAGE,
          payload: location.payload,
        });
      } else {
        const message = getApiErrorMessage(error);

        yield put(
          showErrorNotification({
            message,
            messageId: message ? '' : 'testPlanLoadingFailed',
          }),
        );
      }
    }

    return;
  }

  try {
    yield put({
      type: FETCH_START,
      payload: { projectKey },
      meta: { namespace: TEST_PLAN_TEST_CASES_NAMESPACE },
    });

    let planTestCases: TestPlanTestCaseDto;

    if (!action.payload.folderId) {
      planTestCases = (yield call(fetch, URLS.testPlanTestCases(projectKey, testPlanId, params), {
        signal: controller.signal,
      })) as TestPlanTestCaseDto;
    } else {
      const folderFilter = (yield call(
        getTestPlanFolderFilter,
        testPlanId,
        action.payload.folderId,
      )) as Record<string, string | number>;

      planTestCases = (yield call(
        fetch,
        URLS.testPlanTestCases(projectKey, testPlanId, { ...folderFilter, ...params }),
        { signal: controller.signal },
      )) as TestPlanTestCaseDto;
    }

    yield put(fetchSuccessAction(TEST_PLAN_TEST_CASES_NAMESPACE, planTestCases));
  } catch (error) {
    const isCancellation = error instanceof Error && error.message === 'REQUEST_CANCELED';

    if (!isCancellation) {
      yield put(fetchErrorAction(TEST_PLAN_TEST_CASES_NAMESPACE, error));
    }
  }
}

function* watchGetTestPlans() {
  yield takeLatest(GET_TEST_PLANS, getTestPlans);
}

function handleLogoutDuringTestPlanFetch(): void {
  const controller = abortController;
  abortController = undefined;
  pendingForcedReloadPlanId = undefined;
  controller?.abort();
}

function* watchGetTestPlan() {
  yield takeLatest(GET_TEST_PLAN, getTestPlan);
  yield takeEvery(LOGOUT, handleLogoutDuringTestPlanFetch);
}

export function* testPlanSagas() {
  yield all([watchGetTestPlans(), watchGetTestPlan()]);
}
