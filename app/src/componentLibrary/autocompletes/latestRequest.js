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

import { fetch, ERROR_CANCELED } from 'common/utils';

// Runs the search requests of an async autocomplete. A new request cancels the previous one.
// A cancelled or overtaken request settles later; it must not change the options or clear the
// cancellation handle of the newer request, so only the latest request reports its result.
export class LatestRequest {
  cancelToken = null;

  requestId = 0;

  cancel() {
    this.cancelToken?.();
  }

  // onSuccess gets the response; onError is called on any failure except a cancellation.
  run(uri, params, { onSuccess, onError }) {
    this.cancel();

    this.requestId += 1;
    const requestId = this.requestId;
    const settle = (callback) => (result) => {
      if (requestId !== this.requestId) {
        return;
      }
      this.cancelToken = null;
      callback(result);
    };

    fetch(uri, {
      abort: (cancelToken) => {
        this.cancelToken = cancelToken;
      },
      ...params,
    })
      .then(settle(onSuccess))
      .catch(
        settle((error) => {
          if (error.message !== ERROR_CANCELED) {
            onError(error);
          }
        }),
      );
  }
}
