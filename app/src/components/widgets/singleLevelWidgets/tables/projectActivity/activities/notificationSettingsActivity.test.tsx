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

import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IntlProvider } from 'react-intl';
import { UPDATE_NOTIFICATION_SETTINGS } from 'common/constants/actionTypes';
import { NotificationSettingsActivity } from './notificationSettingsActivity';

jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

describe('NotificationSettingsActivity', () => {
  test('renders Teams label for notifications.teams.enabled', () => {
    const activity = {
      actionType: UPDATE_NOTIFICATION_SETTINGS as typeof UPDATE_NOTIFICATION_SETTINGS,
      user: 'alice',
      organizationSlug: 'org',
      projectSlug: 'proj',
      details: {
        history: [
          {
            field: 'notifications.teams.enabled' as const,
            oldValue: 'false' as const,
            newValue: 'true' as const,
          },
        ],
      },
    };

    const html = renderToStaticMarkup(
      <IntlProvider locale="en">
        <NotificationSettingsActivity activity={activity} />
      </IntlProvider>,
    );

    expect(html).toContain('switch Teams from OFF to ON.');
  });
});
