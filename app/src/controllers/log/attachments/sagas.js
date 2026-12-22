/*
 * Copyright 2019 EPAM Systems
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

import { takeLatest, takeEvery, call, put, all, select, take, race } from 'redux-saga/effects';
import { URLS, resolveApiPath } from 'common/urls';
import { fetch } from 'common/utils/fetch';
import { showModalAction, HIDE_MODAL } from 'controllers/modal';
import { showDefaultErrorNotification } from 'controllers/notification';
import { concatFetchData, concatFetchDataAction } from 'controllers/fetch';
import {
  activeRetryIdSelector,
  isLaunchLogSelector,
  logViewModeSelector,
  activeRetrySelector,
  activeLogIdSelector,
} from 'controllers/log/selectors';
import { DETAILED_LOG_VIEW } from 'controllers/log/constants';
import { downloadFile } from 'common/utils/downloadFile';
import { JSON as JSON_TYPE } from 'common/constants/fileTypes';
import { PAGE_KEY, SIZE_KEY } from 'controllers/pagination';
import { projectKeySelector } from 'controllers/project';
import {
  ATTACHMENT_CODE_MODAL_ID,
  ATTACHMENT_HAR_FILE_MODAL_ID,
  ATTACHMENT_IMAGE_MODAL_ID,
  ATTACHMENT_VIDEO_MODAL_ID,
  FETCH_ATTACHMENTS_CONCAT_ACTION,
  CLEAR_ATTACHMENTS_ACTION,
  ATTACHMENT_FETCH_CANCELLED,
  ATTACHMENTS_NAMESPACE,
  DEFAULT_PAGE_SIZE,
  DEFAULT_LOADED_PAGES,
  FETCH_FIRST_ATTACHMENTS_ACTION,
  DOWNLOAD_ATTACHMENT_ACTION,
  OPEN_ATTACHMENT_IN_MODAL_ACTION,
  OPEN_ATTACHMENT_IN_BROWSER_ACTION,
} from './constants';
import {
  getAttachmentModalId,
  extractExtension,
  isTextWithJson,
  createAttachmentName,
  getInlineSafeContentType,
} from './utils';
import { setAttachmentModalLoadingIdAction } from './actionCreators';

function* getAttachmentURL() {
  const projectKey = yield select(projectKeySelector);
  const isLaunchLog = yield select(isLaunchLogSelector);
  const activeRetryId = yield select(activeRetryIdSelector);
  if (isLaunchLog) {
    return URLS.launchLogs(projectKey, activeRetryId);
  }
  const logViewMode = yield select(logViewModeSelector);
  if (logViewMode === DETAILED_LOG_VIEW) {
    const activeRetry = yield select(activeRetrySelector);
    const retryParentId = yield select(activeLogIdSelector);
    return URLS.logsUnderPath(
      projectKey,
      activeRetry.path,
      retryParentId === activeRetryId ? retryParentId : undefined,
    );
  }
  return URLS.logItems(projectKey, activeRetryId);
}

function* waitForRetryChange(retryId) {
  // A refresh may clear the list after starting a request for the same retry.
  while (true) {
    yield take(CLEAR_ATTACHMENTS_ACTION);
    if ((yield select(activeRetryIdSelector)) !== retryId) {
      yield put({ type: ATTACHMENT_FETCH_CANCELLED });
      return;
    }
  }
}

function* fetchAttachments({ type, payload }) {
  const retryId = yield select(activeRetryIdSelector);
  const firstPage = type === FETCH_FIRST_ATTACHMENTS_ACTION;
  const params = firstPage
    ? {
        'filter.ex.binaryContent': true,
        [SIZE_KEY]: DEFAULT_PAGE_SIZE * DEFAULT_LOADED_PAGES,
        [PAGE_KEY]: 1,
        ...payload.params,
      }
    : payload.params;
  const url = yield call(getAttachmentURL);
  const request = concatFetchDataAction(ATTACHMENTS_NAMESPACE, firstPage ? false : payload.concat)(
    url,
    { params },
  );
  // Keep the request in this task so changing retries also cancels a pending page.
  yield race({
    response: call(concatFetchData, request),
    retryChanged: call(waitForRetryChange, retryId),
  });
}

export function fetchFileData({ projectKey, id }, params) {
  return fetch(URLS.getFileById(projectKey, id), params);
}

/* HAR */
function* openHarModalWorker(data) {
  const harData = yield call(fetchFileData, data);
  yield put(
    showModalAction({
      id: ATTACHMENT_HAR_FILE_MODAL_ID,
      data: { harData, fileName: data.fileName },
    }),
  );
}

/* IMAGE */
export function* openImageModalsWorker(data) {
  const imageData = yield call(fetchFileData, data, { responseType: 'blob' });
  const imageURL = URL.createObjectURL(imageData);
  yield put(
    showModalAction({
      id: ATTACHMENT_IMAGE_MODAL_ID,
      data: { image: imageURL, contentType: imageData.type, fileName: data.fileName },
    }),
  );
  yield put(setAttachmentModalLoadingIdAction(null));
  yield take(HIDE_MODAL);
  URL.revokeObjectURL(imageURL);
}

/* BINARY */
function* openBinaryModalWorker(data) {
  const binaryData = yield call(fetchFileData, data);
  const shouldStringify =
    typeof binaryData !== 'string' ||
    (data.extension === JSON_TYPE && !isTextWithJson(data.contentType));
  const content = shouldStringify ? JSON.stringify(binaryData, null, 4) : binaryData;
  yield put(
    showModalAction({
      id: ATTACHMENT_CODE_MODAL_ID,
      data: { extension: data.extension, content, id: data.id, fileName: data.fileName },
    }),
  );
}

/* VIDEO */
function* openVideoModalWorker(data) {
  const projectKey = yield select(projectKeySelector);
  const response = yield call(fetch, URLS.createStreamLink(projectKey, data.id), {
    method: 'post',
  });

  yield put(
    showModalAction({
      id: ATTACHMENT_VIDEO_MODAL_ID,
      data: {
        video: response?.url ? resolveApiPath(response.url) : null,
        fileName: data.fileName,
      },
    }),
  );
  yield put(setAttachmentModalLoadingIdAction(null));
  yield take(HIDE_MODAL);
}

const ATTACHMENT_MODAL_WORKERS = {
  [ATTACHMENT_IMAGE_MODAL_ID]: openImageModalsWorker,
  [ATTACHMENT_HAR_FILE_MODAL_ID]: openHarModalWorker,
  [ATTACHMENT_CODE_MODAL_ID]: openBinaryModalWorker,
  [ATTACHMENT_VIDEO_MODAL_ID]: openVideoModalWorker,
};

function* openAttachmentInModal({ payload: { id, contentType, fileName } }) {
  const modalId = getAttachmentModalId(contentType);
  const projectKey = yield select(projectKeySelector);

  if (modalId) {
    const data = {
      projectKey,
      extension: extractExtension(contentType),
      contentType,
      id,
      fileName: fileName || createAttachmentName(id, contentType),
    };
    yield put(setAttachmentModalLoadingIdAction(id));
    try {
      yield call(ATTACHMENT_MODAL_WORKERS[modalId], data);
    } catch (error) {
      yield put(showDefaultErrorNotification(error));
    } finally {
      yield put(setAttachmentModalLoadingIdAction(null));
    }
  }
}

function* downloadAttachment({ payload: { id, contentType } }) {
  const projectKey = yield select(projectKeySelector);

  downloadFile(URLS.getFileById(projectKey, id), {}, createAttachmentName(id, contentType));
}

export function* openAttachmentInBrowser({ payload: id }) {
  const projectKey = yield select(projectKeySelector);
  const response = yield call(fetch, URLS.getFileById(projectKey, id), { responseType: 'blob' });
  const data = new Blob([response], { type: getInlineSafeContentType(response.type) });

  if (window.navigator?.msSaveOrOpenBlob) {
    window.navigator.msSaveOrOpenBlob(data);
  } else {
    const url = URL.createObjectURL(data);
    const newWindow = window.open(url);
    if (newWindow) {
      newWindow.onbeforeunload = () => URL.revokeObjectURL(url);
    } else {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }
  }
}

function* watchFetchAttachments() {
  yield takeLatest(
    [FETCH_FIRST_ATTACHMENTS_ACTION, FETCH_ATTACHMENTS_CONCAT_ACTION],
    fetchAttachments,
  );
}

function* watchOpenAttachmentInModal() {
  yield takeLatest(OPEN_ATTACHMENT_IN_MODAL_ACTION, openAttachmentInModal);
}

function* watchDownloadAttachment() {
  yield takeEvery(DOWNLOAD_ATTACHMENT_ACTION, downloadAttachment);
}

function* watchOpenAttachmentInBrowser() {
  yield takeEvery(OPEN_ATTACHMENT_IN_BROWSER_ACTION, openAttachmentInBrowser);
}

export function* attachmentSagas() {
  yield all([
    watchOpenAttachmentInModal(),
    watchOpenAttachmentInBrowser(),
    watchDownloadAttachment(),
    watchFetchAttachments(),
  ]);
}
