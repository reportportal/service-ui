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

// The API rejects adding folders whose subtrees hold more test cases than its limits, published in
// /api/info (see addByFolderPlanLimitSelector and addByFolderLaunchLimitSelector). A server that does
// not publish them applies this single limit to plans and launches alike.
export const ADD_BY_FOLDER_FALLBACK_LIMIT = 5000;

// The API accepts at most this many folder ids in one add-by-folder request (folderIds @Size(max = 100)).
export const ADD_BY_FOLDER_MAX_FOLDERS = 100;
