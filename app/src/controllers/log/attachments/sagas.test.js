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

import { fetch } from 'common/utils/fetch';
import { runSaga } from 'redux-saga';
import { showModalAction, hideModalAction } from 'controllers/modal';
import {
  attachmentSagas,
  fetchFileData,
  openAttachmentInBrowser,
  openImageModalsWorker,
  releaseReplacedImageURL,
} from './sagas';
import { ATTACHMENT_IMAGE_MODAL_ID, ATTACHMENT_CODE_MODAL_ID } from './constants';

jest.mock('common/utils/fetch', () => ({
  fetch: jest.fn(),
}));

const mockParams = {
  projectKey: 'test_project',
  id: 'abcd',
};

describe('Attachments Sagas', () => {
  test('fetchFileData resolves data', () => {
    const params = { responseType: 'blob' };
    fetchFileData(mockParams, params);
    expect(fetch).toHaveBeenCalledWith('../api/v1/data/test_project/abcd', params);
  });
});

describe('openImageModalsWorker', () => {
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => 'blob:image');
    URL.revokeObjectURL = jest.fn();
  });

  afterEach(() => {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });

  const showImage = (image) =>
    releaseReplacedImageURL(
      showModalAction({ id: ATTACHMENT_IMAGE_MODAL_ID, data: { image, fileName: 'a.png' } }),
    );

  beforeEach(() => {
    // start without an image left displayed by an earlier test
    releaseReplacedImageURL(hideModalAction());
    URL.revokeObjectURL.mockClear();
  });

  test('keeps the image URL while its modal stays open, even when another attachment cancels the worker', () => {
    const gen = openImageModalsWorker({ ...mockParams, fileName: 'a.png' });
    gen.next(); // fetch
    const showStep = gen.next(new Blob(['x']));
    expect(showStep.value.PUT.action.payload.activeModal.data.image).toBe('blob:image');
    showImage('blob:image');
    gen.next(); // reset loading id
    gen.return(); // takeLatest cancels the worker

    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  test('revokes the image URL when its modal is hidden', () => {
    showImage('blob:image');
    releaseReplacedImageURL(hideModalAction());

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:image');
  });

  test('revokes the image URL when another image replaces its modal', () => {
    showImage('blob:first');
    showImage('blob:second');

    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:first');
  });

  test('the attachment sagas revoke the image URL when its modal is hidden', () => {
    const subscribers = [];
    const emit = (action) => subscribers.slice().forEach((callback) => callback(action));
    const task = runSaga(
      {
        subscribe: (callback) => {
          subscribers.push(callback);
          return () => subscribers.splice(subscribers.indexOf(callback), 1);
        },
        dispatch: () => {},
        getState: () => ({}),
      },
      attachmentSagas,
    );
    emit(showModalAction({ id: ATTACHMENT_IMAGE_MODAL_ID, data: { image: 'blob:image' } }));
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    emit(hideModalAction());
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:image');
    task.cancel();
  });

  test('revokes the image URL when another attachment modal replaces its modal', () => {
    showImage('blob:image');
    releaseReplacedImageURL(showModalAction({ id: ATTACHMENT_CODE_MODAL_ID, data: {} }));

    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:image');
  });
});

describe('openAttachmentInBrowser', () => {
  let createObjectURL;
  let revokeObjectURL;
  let openSpy;

  beforeEach(() => {
    jest.useFakeTimers();
    createObjectURL = jest.fn(() => 'blob:attachment');
    revokeObjectURL = jest.fn();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
    openSpy = jest.spyOn(window, 'open').mockImplementation(() => null);
  });

  afterEach(() => {
    openSpy.mockRestore();
    jest.useRealTimers();
  });

  const run = (type) => {
    const saga = openAttachmentInBrowser({ payload: 'abcd' });
    saga.next();
    saga.next('test_project');
    saga.next(new Blob(['content'], { type }));

    return createObjectURL.mock.calls[0][0];
  };

  test.each(['text/html', 'image/svg+xml', 'application/xml', 'application/javascript', ''])(
    'opens a %s attachment as plain text',
    (type) => {
      expect(run(type).type).toBe('text/plain');
    },
  );

  test.each(['image/png', 'application/pdf', 'text/plain', 'video/mp4'])(
    'keeps the inline-safe type %s',
    (type) => {
      expect(run(type).type).toBe(type);
    },
  );

  test('drops content type parameters other than the text charset', () => {
    expect(run('image/png;foo=bar').type).toBe('image/png');
  });

  test('keeps a valid charset of a plain text attachment', () => {
    expect(run('text/plain; charset=Shift_JIS').type).toBe('text/plain;charset=shift_jis');
  });

  test('drops a malformed charset', () => {
    expect(run('text/plain;charset=x"<script>').type).toBe('text/plain');
  });

  test('opens the blob without an opener and keeps its URL valid while the tab is open', () => {
    run('image/png');

    expect(openSpy).toHaveBeenCalledWith('blob:attachment', '_blank', 'noopener,noreferrer');
    expect(createObjectURL).toHaveBeenCalledTimes(1);

    jest.runAllTimers();

    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  test('revokes only URLs older than the 20 most recently opened attachments', () => {
    for (let i = 0; i < 25; i += 1) {
      createObjectURL.mockReturnValueOnce(`blob:attachment-${i}`);
      const saga = openAttachmentInBrowser({ payload: 'abcd' });
      saga.next();
      saga.next('test_project');
      saga.next(new Blob(['content'], { type: 'image/png' }));
    }

    const revoked = revokeObjectURL.mock.calls.map(([url]) => url);

    expect(revoked).toContain('blob:attachment-0');
    expect(revoked).not.toContain('blob:attachment-24');
    expect(revoked).not.toContain('blob:attachment-5');
  });
});
