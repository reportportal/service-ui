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
import { readFileSync } from 'fs';
import { resolve } from 'path';

// Every Skipped status dot uses one grey: e-200 (designer answer of 2026-11-30).
const SKIPPED_DOT_STYLES: [string, RegExp][] = [
  ['executionStatusBadge.scss', /&--skipped\s*{\s*background-color:\s*([^;]+);/],
  [
    '../manualLaunchExecutionPage/executionStatusDropdown/executionStatusDropdown.scss',
    /@mixin status-indicator-skipped\s*{\s*background-color:\s*([^;]+);/,
  ],
  [
    '../../testPlansPage/testPlanSidePanel/executionStatusCard/executionStatusCard.scss',
    /&--skipped\s*{\s*background-color:\s*([^;]+);/,
  ],
];

describe('Skipped status dot colour', () => {
  test.each(SKIPPED_DOT_STYLES)('%s uses the e-200 token', (file, rule) => {
    const [, colour] = rule.exec(readFileSync(resolve(__dirname, file), 'utf8')) ?? [];

    expect(colour).toBe('var(--rp-ui-base-e-200)');
  });
});
