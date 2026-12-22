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

import { LDAP, SAML, GITHUB, JIRA, RALLY, SAUCE_LABS, EMAIL } from 'common/constants/pluginNames';
import { AUTHORIZATION_GROUP_TYPE, BTS_GROUP_TYPE } from 'common/constants/pluginsGroupTypes';
import { isConnectionTestSupported, isEditableWhilePluginOff } from './utils';

describe('isConnectionTestSupported', () => {
  test.each([LDAP, SAML, GITHUB])('%s never runs the test, as on its settings page', (name) => {
    expect(isConnectionTestSupported(name)).toBe(false);
  });

  test('every other plugin is tested, as on its settings page', () => {
    expect(isConnectionTestSupported(JIRA)).toBe(true);
  });
});

// what service-api can save while the plugin is not loaded
describe('isEditableWhilePluginOff', () => {
  test.each([LDAP, SAML, GITHUB])(
    '%s goes through the auth handler, so it stays editable',
    (name) => {
      expect(isEditableWhilePluginOff(name, AUTHORIZATION_GROUP_TYPE)).toBe(true);
    },
  );

  test.each([EMAIL, 'qa-space'])('%s has its own service, so it stays editable', (name) => {
    expect(isEditableWhilePluginOff(name, null)).toBe(true);
  });

  test.each([JIRA, RALLY, SAUCE_LABS])('%s asks the plugin, so it is read only', (name) => {
    expect(isEditableWhilePluginOff(name, BTS_GROUP_TYPE)).toBe(false);
  });
});
