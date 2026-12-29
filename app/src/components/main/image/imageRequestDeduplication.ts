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
import type { ImageRequestTask } from './imageRequestQueue';

interface PendingImageRequest {
  task: ImageRequestTask<Blob>;
  subscribersCount: number;
}

const pendingRequests = new Map<string, PendingImageRequest>();

const removePendingRequest = (key: string, request: PendingImageRequest): void => {
  if (pendingRequests.get(key) === request) {
    pendingRequests.delete(key);
  }
};

const getPendingRequest = (
  key: string,
  createTask: () => ImageRequestTask<Blob>,
): PendingImageRequest => {
  const pendingRequest = pendingRequests.get(key);

  if (pendingRequest) {
    return pendingRequest;
  }

  const request: PendingImageRequest = { task: createTask(), subscribersCount: 0 };
  const handleSettled = () => removePendingRequest(key, request);

  pendingRequests.set(key, request);
  request.task.promise.then(handleSettled, handleSettled);

  return request;
};

// the request itself is cancelled only when all its subscribers have cancelled
export const deduplicateImageRequest = (
  key: string,
  createTask: () => ImageRequestTask<Blob>,
): ImageRequestTask<Blob> => {
  const request = getPendingRequest(key, createTask);
  let isFinished = false;
  let rejectSubscriber: ((reason: Error) => void) | null = null;

  request.subscribersCount += 1;

  const promise = new Promise<Blob>((resolve, reject) => {
    rejectSubscriber = reject;
    request.task.promise.then(resolve, reject).finally(() => {
      isFinished = true;
    });
  });

  const cancel = (): void => {
    if (isFinished) {
      return;
    }
    isFinished = true;
    request.subscribersCount -= 1;
    rejectSubscriber?.(new Error(ERROR_CANCELED));

    if (request.subscribersCount === 0) {
      removePendingRequest(key, request);
      request.task.cancel();
    }
  };

  return { promise, cancel };
};
