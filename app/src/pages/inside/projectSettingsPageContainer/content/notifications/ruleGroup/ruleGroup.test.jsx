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
import { Toggle } from '@reportportal/ui-kit';
import { updateNotificationStateAction } from 'controllers/project/actionCreators';
import {
  mockReactIntl,
  mockReactTracking,
  mockUserPermissions,
} from 'pages/inside/common/testUtils/sectionTestMocks';
import { TEAMS } from 'common/constants/pluginNames';
import { EmptyRuleState } from '../emptyRuleState';
import { RuleGroup } from './ruleGroup';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: jest.fn(),
  useSelector: jest.fn(),
}));
jest.mock('react-intl', () => mockReactIntl());
jest.mock('react-tracking', () => mockReactTracking());
jest.mock('hooks/useUserPermissions', () => mockUserPermissions({ canUpdateSettings: true }));

describe('RuleGroup', () => {
  const dispatch = jest.fn();

  beforeEach(() => {
    dispatch.mockClear();
    useDispatch.mockReturnValue(dispatch);
    useSelector.mockReturnValue({ organizationSlug: 'org', projectSlug: 'proj' });
  });

  test('uses ruleType for attribute key, automation id, modal type, and pluginTitle for labels', () => {
    const wrapper = shallow(
      <RuleGroup
        pluginName={TEAMS}
        pluginTitle="Teams"
        ruleType="teams"
        isPluginEnabled
        rules={[]}
      />,
    );

    expect(wrapper.prop('data-automation-id')).toBe('teamsRulesSection');
    expect(wrapper.find(Toggle).find('i').text()).toBe('Teams');
    expect(wrapper.find(EmptyRuleState).prop('ruleName')).toBe('Teams');

    wrapper.find(Toggle).prop('onChange')({ target: { checked: true } });
    expect(dispatch).toHaveBeenCalledWith(
      updateNotificationStateAction(true, 'notifications.teams.enabled'),
    );

    wrapper.find(EmptyRuleState).prop('onCreateClick')();
    expect(dispatch.mock.calls[1][0].payload.activeModal).toMatchObject({
      id: 'addEditNotificationModal',
      data: expect.objectContaining({ type: 'teams' }),
    });
  });
});
