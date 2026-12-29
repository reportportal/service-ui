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

import { ERROR_CANCELED } from 'common/utils/fetch';
import { deduplicateImageRequest } from './imageRequestDeduplication';

const createRequest = () => {
  let resolve: (file: Blob) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  const promise = new Promise<Blob>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  const cancel = jest.fn(() => reject(new Error(ERROR_CANCELED)));

  return { resolve, reject, cancel, createTask: jest.fn(() => ({ promise, cancel })) };
};

describe('deduplicateImageRequest', () => {
  const file = new Blob(['image']);

  test('sends one request for simultaneous subscribers', async () => {
    const { createTask, resolve } = createRequest();
    const first = deduplicateImageRequest('same', createTask);
    const second = deduplicateImageRequest('same', createTask);

    resolve(file);

    expect(await Promise.all([first.promise, second.promise])).toEqual([file, file]);
    expect(createTask).toHaveBeenCalledTimes(1);
  });

  test('keeps the request while at least one subscriber is waiting', async () => {
    const { createTask, resolve, cancel } = createRequest();
    const first = deduplicateImageRequest('partial', createTask);
    const second = deduplicateImageRequest('partial', createTask);

    first.cancel();
    first.cancel();

    await expect(first.promise).rejects.toThrow(ERROR_CANCELED);
    expect(cancel).not.toHaveBeenCalled();

    resolve(file);
    expect(await second.promise).toBe(file);
  });

  test('cancels the request with the last subscriber and starts a new one afterwards', async () => {
    const cancelled = createRequest();
    const first = deduplicateImageRequest('all', cancelled.createTask);
    const second = deduplicateImageRequest('all', cancelled.createTask);

    first.cancel();
    second.cancel();

    await expect(first.promise).rejects.toThrow(ERROR_CANCELED);
    await expect(second.promise).rejects.toThrow(ERROR_CANCELED);
    expect(cancelled.cancel).toHaveBeenCalledTimes(1);

    const next = createRequest();
    const third = deduplicateImageRequest('all', next.createTask);
    next.resolve(file);

    expect(await third.promise).toBe(file);
    expect(next.createTask).toHaveBeenCalledTimes(1);
  });

  test('passes the error to every subscriber', async () => {
    const { createTask, reject } = createRequest();
    const first = deduplicateImageRequest('error', createTask);
    const second = deduplicateImageRequest('error', createTask);
    const error = { status: 404 };

    reject(error);

    await expect(first.promise).rejects.toBe(error);
    await expect(second.promise).rejects.toBe(error);
  });
});
