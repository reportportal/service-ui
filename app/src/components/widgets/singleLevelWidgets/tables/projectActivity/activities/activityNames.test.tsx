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

import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IntlProvider } from 'react-intl';
import {
  CREATE_NOTIFICATION_RULE,
  DELETE_LAUNCH,
  DELETE_NOTIFICATION_RULE,
  UPDATE_NOTIFICATION_RULE,
} from 'common/constants/actionTypes';
import { NOTIFICATIONS } from 'common/constants/settingsTabs';
import { Launch } from './launch';
import { RuleNotificationActivity } from './notificationRuleActivity';
import { getProjectSettingTabPageLink } from './utils';

jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: ({
    children,
    className,
    target,
    to,
  }: {
    children?: ReactElement;
    className?: string;
    target?: string;
    to?: { payload?: { organizationSlug?: string; projectSlug?: string; settingsTab?: string } };
  }) => {
    const { organizationSlug, projectSlug, settingsTab } = to?.payload ?? {};
    const href = `/${organizationSlug}/${projectSlug}/${settingsTab}`;

    return (
      <a href={href} className={className} target={target}>
        {children}
      </a>
    );
  },
}));

jest.mock('./utils', () => ({
  getTestItemPageLink: jest.fn(),
  getProjectSettingTabPageLink: jest.fn(
    (organizationSlug: string, projectSlug: string, settingsTab: string) => ({
      payload: { organizationSlug, projectSlug, settingsTab },
    }),
  ),
}));

jest.mock('controllers/pages', () => ({
  PROJECT_LAUNCHES_PAGE: 'PROJECT_LAUNCHES_PAGE',
}));

const render = (element: ReactElement) =>
  renderToStaticMarkup(<IntlProvider locale="en">{element}</IntlProvider>);

const getBoldName = (name: string) => `<span class="activity-name">${name}</span>`;

describe('Project activity entity names', () => {
  test('renders the deleted launch name in bold', () => {
    const html = render(
      <Launch
        activity={{ actionType: DELETE_LAUNCH, user: 'alice', objectName: 'Demo launch #3' }}
      />,
    );

    expect(html).toContain(`deleted launch ${getBoldName('Demo launch #3')}.`);
  });

  test.each([
    [CREATE_NOTIFICATION_RULE, 'created'],
    [UPDATE_NOTIFICATION_RULE, 'updated'],
    [DELETE_NOTIFICATION_RULE, 'deleted'],
  ] as const)('renders the notification rule name as a link for %s', (actionType, verb) => {
    const html = render(
      <RuleNotificationActivity
        activity={{
          actionType,
          user: 'alice',
          objectName: 'My rule',
          organizationSlug: 'org',
          projectSlug: 'project',
        }}
      />,
    );

    expect(getProjectSettingTabPageLink).toHaveBeenCalledWith('org', 'project', NOTIFICATIONS);
    expect(html).toContain(
      `${verb} Notification rule <a href="/org/project/${NOTIFICATIONS}" class="link" target="_blank">My rule</a>.`,
    );
  });

  test('keeps the rule state next to the rule name link', () => {
    const html = render(
      <RuleNotificationActivity
        activity={{
          actionType: UPDATE_NOTIFICATION_RULE,
          user: 'alice',
          objectName: 'My rule',
          organizationSlug: 'org',
          projectSlug: 'project',
          details: { history: [{ field: 'enabled', oldValue: 'false', newValue: 'true' }] },
        }}
      />,
    );

    expect(getProjectSettingTabPageLink).toHaveBeenCalledWith('org', 'project', NOTIFICATIONS);
    expect(html).toContain(
      `<a href="/org/project/${NOTIFICATIONS}" class="link" target="_blank">My rule</a>. Rule is enabled.`,
    );
  });
});
