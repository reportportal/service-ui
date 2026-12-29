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

import { EPAM, GITHUB, LDAP, SAML } from 'common/constants/pluginNames';
import { getAuthProviderLabel, getSoleAuthProviderProductName, isSoleLdapAuth } from './utils';

describe('getAuthProviderLabel', () => {
  test('returns mapped label for known auth plugins', () => {
    expect(getAuthProviderLabel(SAML)).toBe('SAML');
    expect(getAuthProviderLabel(LDAP)).toBe('LDAP');
    expect(getAuthProviderLabel(GITHUB)).toBe('GITHUB');
    expect(getAuthProviderLabel(SAML.toUpperCase())).toBe('SAML');
  });

  test('strips plugin prefix for unknown auth plugins', () => {
    expect(getAuthProviderLabel('plugin-auth-okta')).toBe('OKTA');
  });

  test('uppercases non-plugin provider names', () => {
    expect(getAuthProviderLabel('github')).toBe('GITHUB');
  });
});

describe('getSoleAuthProviderProductName', () => {
  test.each([
    [GITHUB, 'GitHub'],
    [EPAM, 'EPAM'],
    [SAML, 'SAML'],
    ['github', 'GitHub'],
    [GITHUB.toUpperCase(), 'GitHub'],
  ])('returns the product name for sole provider %s', (authType, expected) => {
    expect(getSoleAuthProviderProductName({ [authType]: { path: '/path' } })).toBe(expected);
  });

  test('returns null when the provider has no product name', () => {
    expect(getSoleAuthProviderProductName({ 'plugin-auth-okta': { path: '/okta' } })).toBeNull();
  });

  test('returns null when there is not exactly one provider', () => {
    expect(getSoleAuthProviderProductName()).toBeNull();
    expect(getSoleAuthProviderProductName({})).toBeNull();
    expect(getSoleAuthProviderProductName({ [GITHUB]: {}, [SAML]: {} })).toBeNull();
  });
});

describe('isSoleLdapAuth', () => {
  test('returns true when authExtensions has only LDAP', () => {
    expect(isSoleLdapAuth({ [LDAP]: { button: 'LDAP', path: '/ldap' } })).toBe(true);
    expect(isSoleLdapAuth({ [LDAP.toUpperCase()]: { button: 'LDAP' } })).toBe(true);
  });

  test('returns false when authExtensions is empty', () => {
    expect(isSoleLdapAuth()).toBe(false);
    expect(isSoleLdapAuth({})).toBe(false);
  });

  test('returns false when sole provider is not LDAP', () => {
    expect(isSoleLdapAuth({ [GITHUB]: { path: '/github' } })).toBe(false);
    expect(isSoleLdapAuth({ [SAML]: { path: '/saml' } })).toBe(false);
  });

  test('returns false when LDAP is one of multiple providers', () => {
    expect(
      isSoleLdapAuth({
        [LDAP]: { button: 'LDAP' },
        [GITHUB]: { path: '/github' },
      }),
    ).toBe(false);
  });
});
