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

// Kill switch of the flat (virtualised) log rows. When false the logs grid renders the recursive
// nested rows of the shared grid, as before.
// Off (decision of 2026-11-30) because of known defects of the virtualised grid found in browser
// QA, to be fixed before it is switched on again:
// - "Next error" does not reach an error inside a paged nested step;
// - "Load previous 300" at the top loads 3-4 pages at once;
// - the view jumps when the log size is Large or the message is Markdown;
// - after "Load current step" the anchored log can stay off-screen.
// Once it passes browser QA and the perf protocol, the switch and the old path are to be removed.
// Known limitation of the virtualised grid: only the rendered rows are in the DOM, so the browser
// find (Ctrl+F) finds the text of these rows only.
export const LOGS_VIRTUALIZATION_ENABLED = false;
