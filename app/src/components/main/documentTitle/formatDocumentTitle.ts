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

import { PRODUCT_TITLE, TITLE_SEPARATOR } from './constants';

// Parts can come from the URL, where redux-first-router gives numbers for numeric segments ("5.14").
export const formatDocumentTitle = (
  parts: Array<string | number | null | undefined> = [],
): string =>
  [...parts.map((part) => String(part ?? '').trim()).filter(Boolean), PRODUCT_TITLE].join(
    TITLE_SEPARATOR,
  );
