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

import { DEMO_DATA, GENERAL } from 'common/constants/settingsTabs';
import { ORGANIZATION_SETTINGS_VIEWS } from './organizationsPageEvents';

describe('ORGANIZATION_SETTINGS_VIEWS', () => {
  test('the Demo data tab is viewed as organization_settings_demo_data (event #17)', () => {
    expect(ORGANIZATION_SETTINGS_VIEWS.getOrganizationSettingsPageView(DEMO_DATA)).toEqual({
      action: 'page_view',
      place: 'organization_settings_demo_data',
    });
  });

  test('other tabs keep their name in lower case', () => {
    expect(ORGANIZATION_SETTINGS_VIEWS.getOrganizationSettingsPageView(GENERAL)).toEqual({
      action: 'page_view',
      place: `organization_settings_${GENERAL.toLowerCase()}`,
    });
  });
});
