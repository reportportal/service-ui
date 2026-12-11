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

import { LDAP, SAML, GITHUB, JIRA } from 'common/constants/pluginNames';
import { isConnectionTestSupported } from './utils';

describe('isConnectionTestSupported', () => {
  test.each([LDAP, SAML, GITHUB])('%s never runs the test, as on its settings page', (name) => {
    expect(isConnectionTestSupported(name, {})).toBe(false);
  });

  test('a plugin that declares its commands is tested only if it declares the test', () => {
    expect(isConnectionTestSupported(JIRA, { commonCommands: ['testConnection'] })).toBe(true);
    expect(isConnectionTestSupported(JIRA, { commonCommands: ['getIssueTypes'] })).toBe(false);
  });

  test('a plugin that declares nothing is asked, as its settings page asks it', () => {
    expect(isConnectionTestSupported(JIRA, {})).toBe(true);
    expect(isConnectionTestSupported(JIRA, undefined)).toBe(true);
  });
});
