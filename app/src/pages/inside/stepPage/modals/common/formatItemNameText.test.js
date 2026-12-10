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
import { formatItemNameText } from './formatItemNameText';

const intl = createIntl({ locale: 'en', messages: {} });
const message = { id: 'test.itemName', defaultMessage: 'Ignore <b>{name}</b> in Auto-Analysis?' };

describe('formatItemNameText', () => {
  test('bolds the item name', () => {
    expect(formatItemNameText(intl, message, 'login test')).toBe(
      'Ignore <b>login test</b> in Auto-Analysis?',
    );
  });

  test('renders markup in the item name as text', () => {
    expect(formatItemNameText(intl, message, '<img src=x onerror=alert(1)>')).toBe(
      'Ignore <b>&lt;img src=x onerror=alert(1)&gt;</b> in Auto-Analysis?',
    );
  });
});
