/*
 * Copyright 2025 EPAM Systems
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

import type { TestCaseAiExtension, TestCaseAutomationState } from 'types/aiFactory';

export type TestCasePriority = 'blocker' | 'critical' | 'high' | 'medium' | 'low' | 'unspecified';

export enum TestCaseManualScenario {
  TEXT = 'TEXT',
  STEPS = 'STEPS',
}

export interface Attachment {
  fileName: string;
  fileSize: number;
  id: number;
  fileType: string;
  src?: string;
  hasThumbnail?: boolean;
}

export type Tag = {
  key: string;
  value?: string;
  id: number;
};

export interface Attribute {
  id: number;
  key: string;
  value: string;
}

export interface Requirement {
  id: string;
  value: string;
}

export interface Step {
  id: number;
  instructions: string;
  expectedResult: string;
  attachments?: Attachment[];
  position?: number;
}

export enum ExecutionStatus {
  PASSED = 'PASSED',
  FAILED = 'FAILED',
  IN_PROGRESS = 'IN_PROGRESS',
  STOPPED = 'STOPPED',
  SKIPPED = 'SKIPPED',
  INTERRUPTED = 'INTERRUPTED',
  CANCELLED = 'CANCELLED',
  INFO = 'INFO',
  WARN = 'WARN',
  TO_RUN = 'TO_RUN',
}

export interface Execution {
  id: number;
  launch: {
    id: number;
    name: string;
    number: number;
  };
  status: ExecutionStatus;
  startedAt: number;
  duration: number;
}

export interface ManualScenario {
  manualScenarioType: TestCaseManualScenario;
  id: number;
  executionEstimationTime: number | null;
  requirements: Requirement[];
  preconditions?: {
    value?: string;
    attachments?: Attachment[];
  };
  attributes?: Tag[];
  steps: Step[];
  instructions?: string;
  expectedResult?: string;
  attachments?: Attachment[];
}

export type TestCaseOrigin = 'AI' | 'MANUAL';
export type TestCaseStatus = 'DRAFT' | 'READY';

export interface TestCaseCriterion {
  criterionId?: number;
  name: string;
  score?: number;
  maxPoints?: number;
}

export interface TestCaseMetrics {
  overallScore?: number;
  obsolete?: boolean;
  evaluatedAt?: number;
  criteria?: TestCaseCriterion[];
  tokensIn?: number;
  tokensOut?: number;
  skill?: string;
  pipelineIterationId?: number;
  pipelineIterationNumber?: number;
  model?: string;
  costUsd?: number;
}

export interface TestCase extends Partial<TestCaseAiExtension> {
  origin?: TestCaseOrigin;
  status?: TestCaseStatus;
  defaultVersionId?: number;
  metrics?: TestCaseMetrics;
  unsentReviewComments?: number;
  automationState?: TestCaseAutomationState;
  id: number;
  displayId: string;
  name: string;
  priority?: TestCasePriority;
  createdAt: number;
  description?: string;
  path: string[];
  attributes?: (Tag | Attribute)[];
  updatedAt: number;
  durationTime?: number;
  testFolder: {
    id: number;
  };
  lastExecution?: Execution;
  tags?: { key: string }[];
  manualScenario?: ManualScenario;
}

export interface ExtendedTestCase extends TestCase {
  manualScenario?: ManualScenario;
  lastExecution?: Execution;
  executions?: Execution[];
}
