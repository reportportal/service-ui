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

import { mount } from 'enzyme';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { fetch } from 'common/utils';
import { UPSA } from 'common/constants/accountType';
import { EPAM } from 'common/constants/pluginNames';
import { PersonalInfoBlock } from './personalInfoBlock';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('controllers/plugins', () => ({
  isEpamPluginEnabledSelector: () => true,
}));
jest.mock('./userInfo/userInfo', () => ({ UserInfo: () => null }));
jest.mock('components/main/image', () => ({ Image: () => null }));

const render = ({ project, organization }) =>
  mount(
    <Provider
      store={createStore((state) => state, {
        user: { info: { userId: 'upsa-user', id: 7, accountType: UPSA }, settings: {} },
        appInfo: {},
        project: { info: project },
        organizations: { organization: { activeOrganization: organization } },
      })}
    >
      <IntlProvider locale="en" onError={() => {}}>
        <PersonalInfoBlock />
      </IntlProvider>
    </Provider>,
  );

describe('PersonalInfoBlock synchronize', () => {
  beforeEach(() => {
    fetch.mockReset();
    fetch.mockResolvedValue({});
  });

  test('sends the current project, so a user who is not an administrator is checked there', () => {
    const wrapper = render({
      project: { projectId: 11, projectKey: 'org_project' },
      organization: { id: 5 },
    });

    wrapper.find('button').last().simulate('click');

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(`plugins/${EPAM}/commands/synchronize`),
      {
        method: 'post',
        data: {
          context: { integration_id: undefined, project_id: 11, org_id: 5 },
          arguments: { userId: 7 },
        },
      },
    );
  });
});
