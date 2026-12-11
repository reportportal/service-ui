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

import { put } from 'redux-saga/effects';
import { fetch } from 'common/utils/fetch';
import { showModalAction } from 'controllers/modal';
import { ATTACHMENT_IMAGE_MODAL_ID } from './constants';
import { fetchFileData, openAttachmentInBrowser, openImageModalsWorker } from './sagas';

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

describe('openAttachmentInBrowser', () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;
  let openSpy;

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => 'blob:attachment');
    URL.revokeObjectURL = jest.fn();
    openSpy = jest.spyOn(window, 'open').mockImplementation(() => ({}));
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    openSpy.mockRestore();
  });

  const openInBrowser = (type) => {
    const saga = openAttachmentInBrowser({ payload: 'abcd' });
    saga.next();
    saga.next('test_project');
    saga.next(new Blob(['content'], { type }));

    expect(openSpy).toHaveBeenCalledWith('blob:attachment');

    return URL.createObjectURL.mock.calls[0][0];
  };

  test.each([
    'text/html',
    'application/xhtml+xml',
    'image/svg+xml',
    'text/xml',
    'application/xml',
    'application/atom+xml',
    'image/vnd.example+xml',
    'text/xsl',
    'application/xslt+xml',
    'application/octet-stream',
    'application/x-unknown',
    '',
  ])('opens a %s attachment as plain text', (type) => {
    expect(openInBrowser(type).type).toBe('text/plain');
  });

  test.each([
    'image/png',
    'image/jpeg',
    'video/mp4',
    'audio/mpeg',
    'application/pdf',
    'text/plain',
    'application/json',
    'text/csv',
    'application/javascript',
    'text/css',
  ])('keeps the %s type', (type) => {
    expect(openInBrowser(type).type).toBe(type);
  });

  test('ignores the case and parameters of the stored type', () => {
    expect(openInBrowser('Text/HTML; charset=UTF-8').type).toBe('text/plain;charset=utf-8');
  });

  test('keeps the charset of a text type', () => {
    expect(openInBrowser('application/json; charset=utf-8').type).toBe(
      'application/json;charset=utf-8',
    );
  });

  test('drops a malformed charset', () => {
    expect(openInBrowser('text/html; charset="x y"').type).toBe('text/plain');
  });

  test('drops the parameters of a media type', () => {
    expect(openInBrowser('image/PNG; name=a.png').type).toBe('image/png');
  });

  test('keeps the attachment content', async () => {
    const opened = openInBrowser('text/html');
    const content = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsText(opened);
    });

    expect(content).toBe('content');
  });
});

describe('openImageModalsWorker', () => {
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => 'blob:image');
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
  });

  test('passes the type of the image to its modal', () => {
    const saga = openImageModalsWorker({ ...mockParams, fileName: 'image.svg' });
    saga.next();

    expect(saga.next(new Blob(['<svg/>'], { type: 'image/svg+xml' })).value).toEqual(
      put(
        showModalAction({
          id: ATTACHMENT_IMAGE_MODAL_ID,
          data: { image: 'blob:image', contentType: 'image/svg+xml', fileName: 'image.svg' },
        }),
      ),
    );
  });
});
