/*
 * Copyright 2025 EPAM Systems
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
  instanceTypeSelector,
  shouldShowExploreCloudPromoSelector,
  tmsEnabledSelector,
  serverSidebarLinksSelector,
  addByFolderPlanLimitSelector,
  addByFolderLaunchLimitSelector,
} from './selectors';
import {
  EPAM,
  INSTANCE_TYPE,
  NOT_PROVIDED,
  SAAS,
  TMS_ENABLED_KEY,
  SERVER_SIDEBAR_LINKS_KEY,
  TMS_ADD_BY_FOLDER_PLAN_LIMIT_KEY,
  TMS_ADD_BY_FOLDER_LAUNCH_LIMIT_KEY,
} from './constants';

const getStateWithInstanceType = (instanceType) => ({
  appInfo: {
    api: {
      environment: {
        [INSTANCE_TYPE]: instanceType,
      },
    },
  },
});

describe('appInfo/selectors', () => {
  describe('instanceTypeSelector', () => {
    test('should return "SAAS" when instance type is set to "SAAS"', () => {
      expect(instanceTypeSelector(getStateWithInstanceType('SAAS'))).toBe(SAAS);
    });

    test('should not match SAAS constant when instance type is set to "SaaS"', () => {
      expect(instanceTypeSelector(getStateWithInstanceType('SaaS'))).not.toBe(SAAS);
    });

    test('should return EPAM when instance type is set to "EPAM"', () => {
      expect(instanceTypeSelector(getStateWithInstanceType('EPAM'))).toBe(EPAM);
    });

    test('should return NOT_PROVIDED when instance type is not set', () => {
      expect(instanceTypeSelector({ appInfo: { api: { environment: {} } } })).toBe(NOT_PROVIDED);
    });
  });

  describe('shouldShowExploreCloudPromoSelector', () => {
    test('should return false for "SAAS" instance type', () => {
      expect(shouldShowExploreCloudPromoSelector(getStateWithInstanceType('SAAS'))).toBe(false);
    });

    test('should return true when instance type is not provided', () => {
      expect(shouldShowExploreCloudPromoSelector({ appInfo: {} })).toBe(true);
    });
  });

  describe('tmsEnabledSelector', () => {
    test('should return true when TMS_ENABLED_KEY is set to "true"', () => {
      const state = {
        appInfo: {
          api: {
            environment: {
              [TMS_ENABLED_KEY]: 'true',
            },
          },
        },
      };
      expect(tmsEnabledSelector(state)).toBe(true);
    });

    test('should return false when TMS_ENABLED_KEY is set to "false"', () => {
      const state = {
        appInfo: {
          api: {
            environment: {
              [TMS_ENABLED_KEY]: 'false',
            },
          },
        },
      };
      expect(tmsEnabledSelector(state)).toBe(false);
    });

    test('should return false when TMS_ENABLED_KEY is not set', () => {
      const state = {
        appInfo: {
          api: {
            environment: {},
          },
        },
      };
      expect(tmsEnabledSelector(state)).toBe(false);
    });

    test('should return false when environment is not set', () => {
      const state = {
        appInfo: {
          api: {},
        },
      };
      expect(tmsEnabledSelector(state)).toBe(false);
    });

    test('should return false when api is not set', () => {
      const state = {
        appInfo: {},
      };
      expect(tmsEnabledSelector(state)).toBe(false);
    });

    test('should return false when appInfo is not set', () => {
      const state = {};
      expect(tmsEnabledSelector(state)).toBe(false);
    });
  });

  describe('serverSidebarLinksSelector', () => {
    const getStateWithLinks = (value) => ({
      appInfo: { api: { extensions: { result: { [SERVER_SIDEBAR_LINKS_KEY]: value } } } },
    });

    test('should return parsed links', () => {
      const links = [{ name: 'Wiki', url: 'https://wiki.example.com' }];
      expect(serverSidebarLinksSelector(getStateWithLinks(JSON.stringify(links)))).toEqual(links);
    });

    test('should return an empty list for malformed JSON', () => {
      expect(serverSidebarLinksSelector(getStateWithLinks('{not json'))).toEqual([]);
    });

    test('should return an empty list when the value is not an array', () => {
      expect(serverSidebarLinksSelector(getStateWithLinks('{"name":"x"}'))).toEqual([]);
    });

    test('should drop entries without a name and url', () => {
      const value = JSON.stringify([null, { name: 'Wiki' }, { name: 'Docs', url: '/docs' }]);
      expect(serverSidebarLinksSelector(getStateWithLinks(value))).toEqual([
        { name: 'Docs', url: '/docs' },
      ]);
    });
  });

  describe('add-by-folder limits', () => {
    const getStateWithLimits = (result) => ({ appInfo: { api: { extensions: { result } } } });

    test('should read the plan and the launch limits published by the server', () => {
      const state = getStateWithLimits({
        [TMS_ADD_BY_FOLDER_PLAN_LIMIT_KEY]: 50000,
        [TMS_ADD_BY_FOLDER_LAUNCH_LIMIT_KEY]: 5000,
      });

      expect(addByFolderPlanLimitSelector(state)).toBe(50000);
      expect(addByFolderLaunchLimitSelector(state)).toBe(5000);
    });

    test('should accept numeric strings', () => {
      const state = getStateWithLimits({
        [TMS_ADD_BY_FOLDER_PLAN_LIMIT_KEY]: '20000',
        [TMS_ADD_BY_FOLDER_LAUNCH_LIMIT_KEY]: ' 3000 ',
      });

      expect(addByFolderPlanLimitSelector(state)).toBe(20000);
      expect(addByFolderLaunchLimitSelector(state)).toBe(3000);
    });

    test('should fall back to 5000 for both when the server does not publish them', () => {
      expect(addByFolderPlanLimitSelector(getStateWithLimits({}))).toBe(5000);
      expect(addByFolderLaunchLimitSelector(getStateWithLimits({}))).toBe(5000);
      expect(addByFolderPlanLimitSelector({ appInfo: {} })).toBe(5000);
      expect(addByFolderLaunchLimitSelector({})).toBe(5000);
    });

    test.each([['abc'], [''], ['  '], [0], [-10], [null], [true], [Number.NaN], [Infinity]])(
      'should fall back to 5000 for an unusable value %p',
      (value) => {
        const state = getStateWithLimits({
          [TMS_ADD_BY_FOLDER_PLAN_LIMIT_KEY]: value,
          [TMS_ADD_BY_FOLDER_LAUNCH_LIMIT_KEY]: value,
        });

        expect(addByFolderPlanLimitSelector(state)).toBe(5000);
        expect(addByFolderLaunchLimitSelector(state)).toBe(5000);
      },
    );
  });
});
