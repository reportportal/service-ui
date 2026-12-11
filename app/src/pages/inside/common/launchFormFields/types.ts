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
import { MessageDescriptor } from 'react-intl';
import { isPlainObject } from 'es-toolkit';

import { ExtendedTestCase } from 'types/testCase';
import type { BatchSelection } from 'pages/inside/common/bulkSelection';

export enum LaunchMode {
  NEW = 'new',
  EXISTING = 'existing',
}

export interface LaunchOption {
  id: number;
  name: string;
}

export interface TestPlanOption {
  id: number;
  name: string;
}

export type OnLaunchChangeHandler = (launch: LaunchOption | null) => void;
export type OnTestPlanChangeHandler = (testPlan: TestPlanOption | null) => void;

export interface Attribute {
  value: string;
  key?: string;
  system?: boolean;
  edited?: boolean;
  new?: boolean;
}

export interface LaunchFormData {
  name: string | LaunchOption;
  selectedLaunch?: LaunchOption;
  description?: string;
  attributes: Attribute[];
  uncoveredTestsOnly?: boolean;
  testPlan?: TestPlanOption;
}

export const isLaunchObject = (value: unknown): value is LaunchOption => {
  return isPlainObject(value) && 'id' in value;
};

export interface CreateManualLaunchDto {
  name: string;
  uuid: string;
  startTime: string;
  mode: string;
  testCaseIds: number[];
  // Folders whose whole subtrees the server adds to the launch.
  folderIds?: number[];
  // "Select all": the test cases of a list, resolved by the server instead of testCaseIds.
  selection?: BatchSelection;
  attributes: Attribute[];
  description?: string;
  testPlan?: { id: number };
}

export interface LaunchFormFieldsProps {
  activeMode?: LaunchMode;
  modesOrder?: LaunchMode[];
  onModeChange?: (mode: LaunchMode) => void;
  onLaunchSelect?: OnLaunchChangeHandler;
  description?: ReactNode;
  isUncoveredTestsCheckboxAvailable?: boolean;
  areAllTestCasesCovered?: boolean;
  hideTestPlanField?: boolean;
  linkedLaunchesTestPlanId?: number;
  isExistingModeDisabled?: boolean;
}

export interface AttributeListFieldProps {
  input: {
    value: unknown[];
    onChange: (value: unknown[]) => void;
  };
  newAttrMessage?: string;
  maxLength?: number;
  showButton?: boolean;
  editable?: boolean;
  defaultOpen?: boolean;
  disabled?: boolean;
  customClass?: string;
  [key: string]: unknown;
}

export interface ExistingLaunchFieldsProps {
  onLaunchSelect?: OnLaunchChangeHandler;
  /** When set, only Manual Launches linked to this Test Plan are listed. */
  linkedLaunchesTestPlanId?: number;
}

export interface NewLaunchFieldsProps {
  hideTestPlanField?: boolean;
  descriptionPlaceholder?: string;
  testPlanPlaceholder?: string;
  descriptionRef?: React.RefObject<HTMLTextAreaElement>;
  testPlanMenuClassName?: string;
  testPlanNotice?: ReactNode;
  autocompleteProps?: {
    useFixedPositioning?: boolean;
    keyMenuClassName?: string;
    valueMenuClassName?: string;
  };
}

export interface BaseLaunchModalProps {
  testCases: ExtendedTestCase[];
  selectedTestCaseIds?: number[];
  /** "Select all": the test cases of the Test Case Library list instead of the IDs. */
  selection?: BatchSelection;
  folderId?: number;
  // Several folders at once (e.g. dropped in the test library side panel); used instead of folderId.
  folderIds?: number[];
  testPlanId?: number;
  modalTitle: string;
  okButtonText: MessageDescriptor;
  description?: ReactNode;
  className?: string;
  isUncoveredTestsCheckboxAvailable?: boolean;
  hideTestPlanField?: boolean;
  defaultMode?: LaunchMode;
  modesOrder?: LaunchMode[];
  /** When set, "Add to existing launch" lists only launches linked to this Test Plan. */
  linkedLaunchesTestPlanId?: number;
  onClearSelection?: () => void;
  onSubmitSuccess?: (mode: LaunchMode) => void;
}
