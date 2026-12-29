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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

import { loadCoreMessages } from './coreMessages';

jest.mock('../../../localization/translated/ru.json', () => {
  throw new Error('ChunkLoadError');
});

describe('loadCoreMessages', () => {
  test('loads the catalog of the language', async () => {
    const messages = await loadCoreMessages('es');

    expect(Object.keys(messages).length).toBeGreaterThan(0);
  });

  test('has no catalog for English', async () => {
    expect(await loadCoreMessages('en')).toEqual({});
  });

  test('falls back to the default messages when the catalog is not loaded', async () => {
    expect(await loadCoreMessages('ru')).toEqual({});
  });
});
