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
import { IntlProvider } from 'react-intl';
import { EPAM, GITHUB, LDAP, SAML } from 'common/constants/pluginNames';
import { startSsoAuthFlow } from 'pages/outside/common/utils';
import { ExternalLoginBlock } from './externalLoginBlock';

const mockDispatch = jest.fn();

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
}));
jest.mock('react-tracking', () => ({
  ...jest.requireActual('react-tracking'),
  useTracking: () => ({ trackEvent: () => {} }),
}));
jest.mock('pages/outside/common/utils', () => ({
  ...jest.requireActual('pages/outside/common/utils'),
  startSsoAuthFlow: jest.fn(() => () => {}),
}));

const github = { button: 'Admin GitHub title', path: '/oauth/login/github' };
const epam = { button: 'Admin EPAM title', path: '/oauth/login/epam' };
const saml = { button: 'Admin SAML title', path: '/saml' };
const severalSaml = { providers: { Okta: '/saml/okta', Azure: '/saml/azure' } };

const render = (externalAuth) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <ExternalLoginBlock externalAuth={externalAuth} />
    </IntlProvider>,
  );

describe('ExternalLoginBlock', () => {
  beforeEach(() => {
    mockDispatch.mockClear();
    startSsoAuthFlow.mockClear();
  });

  test.each([
    ['GitHub', { [GITHUB]: github }, 'Login with GitHub'],
    ['EPAM', { [EPAM]: epam }, 'Login with EPAM'],
    ['SAML', { [SAML]: saml }, 'Login with SAML'],
    ['SAML with several integrations', { [SAML]: severalSaml }, 'Login with SAML'],
    ['a provider without a product name', { 'plugin-auth-okta': saml }, 'Login with SSO'],
  ])('shows the right label and starts the flow for sole %s', (name, externalAuth, label) => {
    const button = render(externalAuth).find('button');
    const [[authType, val]] = Object.entries(externalAuth);

    expect(button.text()).toBe(label);

    button.simulate('click');

    expect(startSsoAuthFlow).toHaveBeenCalledWith(expect.objectContaining({ authType, val }));
  });

  test('shows "Login with SSO" and opens the provider selection for several providers', () => {
    const button = render({ [GITHUB]: github, [SAML]: saml }).find('button');

    expect(button.text()).toBe('Login with SSO');

    button.simulate('click');

    expect(startSsoAuthFlow).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(mockDispatch.mock.calls[0][0])).toContain('"selectSso":"true"');
  });

  test.each([
    ['there are no providers', {}],
    ['LDAP is the sole provider', { [LDAP]: { path: '/ldap' } }],
  ])('renders no button when %s', (name, externalAuth) => {
    expect(render(externalAuth).find('button').exists()).toBe(false);
  });
});
