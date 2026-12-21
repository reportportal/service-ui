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

import { FOLDER_NAME_MAX_LENGTH } from '../constants';

const DUPLICATE_SUFFIX = ' (1)';

// The suggested name must fit the folder name limit, so the original name is cut before the suffix.
export const getDuplicateFolderName = (folderName: string) =>
  `${folderName.slice(0, FOLDER_NAME_MAX_LENGTH - DUPLICATE_SUFFIX.length)}${DUPLICATE_SUFFIX}`;
