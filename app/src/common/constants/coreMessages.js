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

// Core (host) message catalog per language, each one is a separate chunk. `en` is intentionally
// absent: English is covered by `defaultMessage` in `defineMessages`.
const CORE_MESSAGES_LOADERS = {
  ru: () => import('../../../localization/translated/ru.json'),
  be: () => import('../../../localization/translated/be.json'),
  uk: () => import('../../../localization/translated/uk.json'),
  zh: () => import('../../../localization/translated/zh.json'),
  es: () => import('../../../localization/translated/es.json'),
};

// Without the catalog the default messages are shown, so a failed load does not block the page
export const loadCoreMessages = async (lang) => {
  try {
    const { default: messages } = (await CORE_MESSAGES_LOADERS[lang]?.()) || {};

    return messages || {};
  } catch {
    return {};
  }
};
