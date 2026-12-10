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

import { sanitizeTemplateHtml } from 'common/utils/sanitizeTemplateHtml';
import { escapeHtml } from 'common/utils/escapeHtml';

// Template markup for a message with a bold item name; the name renders as text, not markup
export const formatItemNameText = (intl, message, name) =>
  sanitizeTemplateHtml(
    intl.formatMessage(message, {
      b: (data) => `<b>${data}</b>`,
      name: escapeHtml(name),
    }),
  );
