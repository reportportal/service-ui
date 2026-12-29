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

import { isValidElement } from 'react';
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { legacy_createStore as createStore } from 'redux';
import { DELETE_LAUNCH } from 'common/constants/actionTypes';
import { IMAGE_REQUEST_GROUP } from 'components/main/image/imageRequestGroups';
import { avatarCache } from 'pages/inside/common/userAvatar';
import { ProjectActivity } from './projectActivity';

jest.mock('redux-first-router-link', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('components/main/scrollWrapper', () => ({
  ScrollWrapper: ({ children }) => children,
}));

jest.mock('components/main/absRelTime', () => ({
  AbsRelTime: () => null,
}));

jest.mock('controllers/project', () => ({
  ...jest.requireActual('controllers/project'),
  externalSystemSelector: () => [],
}));

jest.mock('controllers/lang', () => ({
  langSelector: () => 'en',
}));

jest.mock('controllers/pages', () => ({
  ...jest.requireActual('controllers/pages'),
  urlOrganizationSlugSelector: () => 'org',
  urlProjectSlugSelector: () => 'proj',
}));

const mockUserAvatar = jest.fn(() => null);

jest.mock('pages/inside/common/userAvatar', () => ({
  ...jest.requireActual('pages/inside/common/userAvatar'),
  UserAvatar: (props) => mockUserAvatar(props),
}));

describe('ProjectActivity', () => {
  beforeEach(() => {
    mockUserAvatar.mockClear();
  });

  test('passes lazy, requestGroup, avatarCache, and placeholder to UserAvatar', () => {
    const widget = {
      content: {
        result: [
          {
            id: 1,
            actionType: DELETE_LAUNCH,
            objectType: 'launch',
            objectName: 'Demo launch',
            userId: 7,
            user: 'Olena Koval',
            lastModified: Date.now(),
          },
        ],
      },
    };

    mount(
      <Provider store={createStore(() => ({}))}>
        <IntlProvider locale="en" onError={() => {}}>
          <ProjectActivity widget={widget} />
        </IntlProvider>
      </Provider>,
    );

    expect(mockUserAvatar).toHaveBeenCalledTimes(1);
    const props = mockUserAvatar.mock.calls[0][0];
    expect(props).toMatchObject({
      userId: 7,
      userName: 'Olena Koval',
      thumbnail: true,
      lazy: true,
      requestGroup: IMAGE_REQUEST_GROUP.PROJECT_ACTIVITY_AVATARS,
      cache: avatarCache,
    });
    expect(isValidElement(props.placeholder)).toBe(true);
  });
});
