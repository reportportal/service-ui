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

import { runSaga } from 'redux-saga';
import { ERROR_CANCELED, ERROR_UNAUTHORIZED } from 'common/utils/fetch';
import { showDefaultErrorNotification as showDefaultErrorNotificationAction } from './actionCreators';
import { showDefaultErrorNotification } from './sagas';
import { NOTIFICATION_TYPES, SHOW_NOTIFICATION } from './constants';

const run = (error) => {
  const dispatched = [];
  runSaga(
    { dispatch: (action) => dispatched.push(action), getState: () => ({}) },
    showDefaultErrorNotification,
    showDefaultErrorNotificationAction(error),
  );
  return dispatched;
};

describe('controllers/notification/sagas showDefaultErrorNotification', () => {
  test('shows the default error toast with the error text', () => {
    const dispatched = run(new Error('Project not found'));

    expect(dispatched).toHaveLength(1);
    expect(dispatched[0].type).toBe(SHOW_NOTIFICATION);
    expect(dispatched[0].payload).toMatchObject({
      messageId: 'failureDefault',
      type: NOTIFICATION_TYPES.ERROR,
      values: { error: 'Project not found' },
    });
  });

  test.each([ERROR_CANCELED, ERROR_UNAUTHORIZED])(
    'shows nothing for a request that failed with %s, e.g. one canceled by logout',
    (sentinel) => {
      expect(run(new Error(sentinel))).toEqual([]);
    },
  );
});
