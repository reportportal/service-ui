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

import { createIntl } from 'react-intl';
import { formatAdvisorySeverity } from './advisorySeverity';

const intlFor = (locale, messages = {}) => createIntl({ locale, messages });

describe('formatAdvisorySeverity', () => {
  test('a known severity is said in the app language', () => {
    const { formatMessage } = intlFor('ru', { 'AdvisorySeverity.critical': 'критический' });

    expect(formatAdvisorySeverity(formatMessage, 'critical')).toBe('критический');
  });

  test('the registry word is matched regardless of case and spaces', () => {
    const { formatMessage } = intlFor('ru', { 'AdvisorySeverity.high': 'высокий' });

    expect(formatAdvisorySeverity(formatMessage, ' High ')).toBe('высокий');
  });

  test('English keeps the word the registry uses', () => {
    const { formatMessage } = intlFor('en');

    expect(formatAdvisorySeverity(formatMessage, 'warning')).toBe('warning');
  });

  test('an unknown severity is shown as the registry sent it', () => {
    const { formatMessage } = intlFor('ru', { 'AdvisorySeverity.high': 'высокий' });

    expect(formatAdvisorySeverity(formatMessage, 'severe')).toBe('severe');
    expect(formatAdvisorySeverity(formatMessage, 'constructor')).toBe('constructor');
  });
});
