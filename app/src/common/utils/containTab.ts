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

import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

// Only wrap at the edges. Native controls keep their normal arrow and Tab behavior.
export const containTab = (
  event: ReactKeyboardEvent<HTMLElement> | KeyboardEvent,
  root = event.currentTarget,
) => {
  if (
    !(root instanceof HTMLElement) ||
    event.key !== 'Tab' ||
    event.defaultPrevented ||
    !root.contains(event.target as Node)
  )
    return;
  const items = Array.from(
    root.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]'),
  ).filter(
    (item) => item.tabIndex >= 0 && !item.matches(':disabled') && item.getClientRects().length,
  );
  const first = items[0];
  const last = items[items.length - 1];
  if (!first) return;
  if (
    event.shiftKey
      ? event.target === first ||
        event.target === root ||
        (event.target instanceof HTMLElement && event.target.role === 'dialog')
      : event.target === last
  ) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
};
