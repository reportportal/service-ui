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

import { ReactNode } from 'react';
import { VoidFn } from '@reportportal/ui-kit/common';

import { AddToLaunchPlace } from 'analyticsEvents/testCaseLibraryPageEvents';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';

interface BaseAddToLaunchModalProps {
  isUncoveredTestsCheckboxAvailable?: boolean;
  place?: AddToLaunchPlace;
  onClearSelection?: VoidFn;
  /** Name of a single Test Case that is not in the library list (e.g. added from a launch). */
  testCaseName?: string;
  /** Shown under the intro, e.g. when the Test Cases come from a Manual Launch. */
  infoMessage?: ReactNode;
}

export type AddToLaunchModalProps =
  | (BaseAddToLaunchModalProps & {
      folderId: number;
      itemCount: number;
      selectedTestCaseIds?: never;
      selection?: never;
      selectedCount?: never;
    })
  | (BaseAddToLaunchModalProps & {
      selectedTestCaseIds: number[];
      // "Select all": the test cases of the list; selectedCount is their number
      selection?: BatchSelection;
      selectedCount?: number;
      folderId?: never;
      itemCount?: never;
    });
