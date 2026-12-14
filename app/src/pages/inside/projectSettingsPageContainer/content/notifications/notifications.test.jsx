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

import { shallow } from 'enzyme';
import { useDispatch, useSelector } from 'react-redux';
import {
  mockReactIntl,
  mockReactTracking,
  mockUserPermissions,
} from 'pages/inside/common/testUtils/sectionTestMocks';
import { notificationPluginsSelector } from 'controllers/plugins/selectors';
import {
  projectNotificationsSelector,
  projectNotificationsStateSelector,
} from 'controllers/project';
import { projectNotificationsLoadingSelector } from 'controllers/project/selectors';
import { EMAIL, TEAMS } from 'common/constants/pluginNames';
import { Notifications } from './notifications';
import { RuleGroup } from './ruleGroup';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: jest.fn(),
  useSelector: jest.fn(),
}));
jest.mock('react-intl', () => mockReactIntl());
jest.mock('react-tracking', () => mockReactTracking());
jest.mock('hooks/useUserPermissions', () => mockUserPermissions({ canUpdateSettings: true }));
jest.mock('../layout', () => ({
  Layout: ({ children }) => children,
}));

describe('Notifications', () => {
  beforeEach(() => {
    useDispatch.mockReturnValue(jest.fn());
  });

  test('groups rules by details.ruleType with fallback to plugin name and passes pluginTitle', () => {
    const plugins = [
      { name: EMAIL, enabled: true, details: {} },
      {
        name: TEAMS,
        enabled: true,
        details: { name: 'Teams', ruleType: 'teams', ruleFields: [] },
      },
    ];
    const rules = [
      {
        id: 1,
        type: 'email',
        ruleName: 'Email rule',
        recipients: [],
        sendCase: 'always',
        enabled: true,
      },
      {
        id: 2,
        type: 'teams',
        ruleName: 'Teams rule',
        recipients: [],
        sendCase: 'always',
        enabled: true,
      },
    ];

    useSelector.mockImplementation((selector) => {
      if (selector === notificationPluginsSelector) return plugins;
      if (selector === projectNotificationsStateSelector) return true;
      if (selector === projectNotificationsSelector) return rules;
      if (selector === projectNotificationsLoadingSelector) return false;
      return undefined;
    });

    const groups = shallow(<Notifications />).find(RuleGroup);

    expect(groups).toHaveLength(2);
    expect(groups.at(0).props()).toMatchObject({
      pluginName: EMAIL,
      pluginTitle: EMAIL,
      ruleType: EMAIL,
      rules: [rules[0]],
    });
    expect(groups.at(1).props()).toMatchObject({
      pluginName: TEAMS,
      pluginTitle: 'Teams',
      ruleType: 'teams',
      rules: [rules[1]],
    });
  });
});
