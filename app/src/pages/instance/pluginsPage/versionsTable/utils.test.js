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

import {
  compareVersions,
  sortVersionsNewestFirst,
  compareProductVersions,
  findOfferedVersion,
  isLowSeverityAdvisory,
} from './utils';

const order = (versions) =>
  sortVersionsNewestFirst(versions.map((version) => ({ version }))).map((e) => e.version);

describe('compareVersions', () => {
  test('ranks by segment, numerically', () => {
    expect(compareVersions('5.8.0', '5.7.0')).toBeGreaterThan(0);
    expect(compareVersions('5.7.0', '5.8.0')).toBeLessThan(0);
    expect(compareVersions('5.8.0', '5.8.0')).toBe(0);
  });

  // "5.10" after "5.9" is the whole reason this is not a string comparison
  test('ten is above nine, not below one', () => {
    expect(compareVersions('5.10.0', '5.9.0')).toBeGreaterThan(0);
  });

  test('a missing segment is a zero, so 5.7 and 5.7.0 are the same version', () => {
    expect(compareVersions('5.7', '5.7.0')).toBe(0);
    expect(compareVersions('5.7.1', '5.7')).toBeGreaterThan(0);
  });

  // plugins are not disciplined about the third segment, and a version the registry accepted has
  // to sort rather than throw
  test('a version that is not semver still compares', () => {
    expect(compareVersions('5', '4.9.9')).toBeGreaterThan(0);
    expect(compareVersions('', '1.0.0')).toBeLessThan(0);
    expect(compareVersions(undefined, undefined)).toBe(0);
  });

  // service-api ignores build metadata in precedence
  test('build metadata does not take part in the comparison', () => {
    expect(compareVersions('26.0+build.5', '26.0')).toBe(0);
    expect(compareVersions('26.0+build.9', '26.0+build.5')).toBe(0);
    expect(compareVersions('26.1+build.1', '26.0')).toBeGreaterThan(0);
  });

  test('a release outranks the candidates on the way to it', () => {
    expect(compareVersions('5.8.0', '5.8.0-rc1')).toBeGreaterThan(0);
    expect(compareVersions('5.8.0-rc2', '5.8.0-rc1')).toBeGreaterThan(0);
    expect(compareVersions('5.8.0-rc1', '5.7.9')).toBeGreaterThan(0);
  });

  // the defect PluginVersions fixed on the server: compared as one string, rc.10 sorted below
  // rc.2, so a plugin on its tenth candidate was told the second was an upgrade
  test('candidates order by number, not as text', () => {
    expect(compareVersions('5.8.0-rc.10', '5.8.0-rc.2')).toBeGreaterThan(0);
    expect(compareVersions('5.8.0-rc.2', '5.8.0-rc.10')).toBeLessThan(0);
    expect(order(['5.8.0-rc.2', '5.8.0', '5.8.0-rc.10'])).toEqual([
      '5.8.0',
      '5.8.0-rc.10',
      '5.8.0-rc.2',
    ]);
  });

  // as on the server: a segment is read for its leading digits, and one with none is a zero
  test('a segment that is not a number reads as its leading digits, or zero', () => {
    expect(compareVersions('5.x', '5.0')).toBe(0);
    expect(compareVersions('5.1a', '5.1')).toBe(0);
    expect(compareVersions('5.x', '5.1')).toBeLessThan(0);
  });

  test('is the server’s ordering, not a second one', () => {
    expect(compareVersions).toBe(compareProductVersions);
  });
});

describe('sortVersionsNewestFirst', () => {
  test('newest first', () => {
    expect(order(['5.6.0', '5.8.0', '5.6.1', '5.7.0'])).toEqual([
      '5.8.0',
      '5.7.0',
      '5.6.1',
      '5.6.0',
    ]);
  });

  test('does not disturb the list it was handed', () => {
    const versions = [{ version: '5.6.0' }, { version: '5.8.0' }];

    sortVersionsNewestFirst(versions);

    expect(versions.map((e) => e.version)).toEqual(['5.6.0', '5.8.0']);
  });
});

// the explanation has to turn on the same bound the server's verdict did, so these mirror
// the orderings service-api's PluginVersions documents
describe('compareProductVersions', () => {
  test.each([
    ['26.0', '26.0.0', 0],
    ['26.0', '25.9', 1],
    ['1.4.10', '1.4.9', 1],
    ['2.0.0-rc1', '2.0.0', -1],
    ['2.0.0-rc.10', '2.0.0-rc.2', 1],
    ['2.0.0-1', '2.0.0-alpha', -1],
    ['2.0.0-rc', '2.0.0-rc.1', -1],
    ['2.0.0+build.5', '2.0.0', 0],
    ['007.1', '7.1', 0],
    ['99999999999999999999.0', '99999999999999999998.0', 1],
    ['25.10', '25.9', 1],
    ['1.010', '1.9', 1],
    ['1.0.0-2', '1.0.0-10', -1],
    ['1.0.0-alpha', '1.0.0-alpha.1', -1],
    ['1.0.0-rc.99999999999999999999', '1.0.0-rc.2', 1],
    ['2.0.0+build.5', '2.0.0-rc1', 1],
    // Java's split drops the trailing empty identifier
    ['2.0.0-rc.', '2.0.0-rc', 0],
    ['1.4.', '1.4', 0],
  ])('%s against %s is %i', (left, right, expected) => {
    expect(Math.sign(compareProductVersions(left, right))).toBe(expected);
  });
});

describe('findOfferedVersion', () => {
  const versions = [
    { version: '5.9.0', compatible: false },
    { version: '5.8.1', compatible: true, blocked: true },
    { version: '5.8.0', compatible: true },
    { version: '5.7.5' },
    { version: '5.7.0', compatible: true },
  ];

  test('the newest newer version that runs here and is not blocked', () => {
    expect(findOfferedVersion(versions, '5.7.0')).toBe('5.8.0');
  });

  test('nothing when the only newer builds do not run here', () => {
    expect(
      findOfferedVersion([{ version: '5.9.0', compatible: false }, { version: '5.8.0' }], '5.7.0'),
    ).toBeNull();
  });

  test('an undecided verdict is not offered', () => {
    expect(findOfferedVersion([{ version: '5.7.5' }], '5.7.0')).toBeNull();
  });

  test('nothing to offer with nothing installed or no list', () => {
    expect(findOfferedVersion(versions, null)).toBeNull();
    expect(findOfferedVersion(undefined, '5.7.0')).toBeNull();
  });
});

describe('isLowSeverityAdvisory', () => {
  test.each([
    ['low', true],
    ['MEDIUM', true],
    ['high', false],
    ['critical', false],
    ['unknown', false],
    [undefined, false],
  ])('%s', (severity, low) => {
    expect(isLowSeverityAdvisory({ severity })).toBe(low);
  });
});
