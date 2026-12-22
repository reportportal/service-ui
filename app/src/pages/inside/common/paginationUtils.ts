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

import { TABLE_PAGE_SIZE_OPTIONS } from './paginationConstants';

// A page size saved before the option list changed (e.g. 25) or typed in the URL is not
// in the page size selector: such a value falls back to the default page size.
export const getAllowedPageSize = (
  pageSize: unknown,
  defaultPageSize: number,
  pageSizeOptions: number[] = TABLE_PAGE_SIZE_OPTIONS,
): number => {
  const size = Number(pageSize);

  return pageSizeOptions.includes(size) ? size : defaultPageSize;
};
