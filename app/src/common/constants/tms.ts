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

// Mirror of the server property rp.tms.add-by-folder.max-test-cases: the API rejects adding folders
// whose subtrees hold more test cases than this, so the UI says so before sending the request.
export const ADD_BY_FOLDER_LIMIT = 5000;

// The API accepts at most this many folder ids in one add-by-folder request (folderIds @Size(max = 100)).
export const ADD_BY_FOLDER_MAX_FOLDERS = 100;
