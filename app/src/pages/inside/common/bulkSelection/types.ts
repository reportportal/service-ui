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

/**
 * "Select all" of a batch request: every item of the list (the same filter parameters as the
 * list request) except the excluded ones. The server resolves the items in the transaction of
 * the batch action.
 */
export interface BatchSelection {
  selectAll: true;
  filter: Record<string, string[]>;
  excludedIds: number[];
  /** The list is the test case list of this Test Plan instead of the Test Case Library. */
  testPlanId?: number;
  /** Only the test cases not covered in the Test Plan ("uncovered tests only"). */
  uncoveredOnly?: boolean;
}

export interface SelectableRow {
  id: number;
}
