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

import { act } from 'react';
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import fetchJsonp from 'fetch-jsonp';
import { OutsideLoginFooter } from './outsideLoginFooter';

const mockDispatch = jest.fn();

jest.mock('fetch-jsonp', () => jest.fn());
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: () => 'DEFAULT',
}));
jest.mock('react-tracking', () => ({
  useTracking: () => ({ trackEvent: () => {} }),
}));
jest.mock(
  'layouts/common/appSidebar/helpAndService/modals/versionsOfConnectedServicesModal/versionsOfConnectedServicesModal',
  () => ({}),
);

const VERSIONS_URL = 'https://status.reportportal.io/versions';
const latestVersions = { 'reportportal/service-api': '6.0.0' };

const render = async () => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <IntlProvider locale="en" onError={() => {}}>
        <OutsideLoginFooter />
      </IntlProvider>,
    );
  });
  wrapper.update();
  return wrapper;
};

describe('OutsideLoginFooter', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    mockDispatch.mockClear();
    fetchJsonp.mockReset();
    fetchJsonp.mockResolvedValue({ json: () => Promise.resolve(latestVersions) });
    global.fetch = jest.fn(() => Promise.reject(new Error('blocked by connect-src')));
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  // The login page CSP allows status.reportportal.io in script-src only, like the other places
  // that load these versions, so the footer must load them as JSONP and not with fetch().
  it('loads the latest versions as JSONP, not with fetch', async () => {
    await render();

    expect(fetchJsonp).toHaveBeenCalledWith(VERSIONS_URL, { jsonpCallback: 'jsonp' });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('passes the loaded versions to the service versions modal', async () => {
    const wrapper = await render();

    wrapper.find('button.service-version-link').simulate('click');

    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: {
          activeModal: expect.objectContaining({
            id: 'versionsOfConnectedServicesModal',
            data: expect.objectContaining({ latestServiceVersions: latestVersions }),
          }),
        },
      }),
    );
  });
});
