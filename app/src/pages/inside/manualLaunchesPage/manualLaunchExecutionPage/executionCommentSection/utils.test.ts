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

import { EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT } from './constants';
import { fitTextareaHeight } from './utils';

const createTextarea = (scrollHeight: number) => {
  const textarea = document.createElement('textarea');
  Object.defineProperty(textarea, 'scrollHeight', { configurable: true, value: scrollHeight });
  return textarea;
};

describe('fitTextareaHeight', () => {
  it('grows the field to the whole text plus borders', () => {
    const textarea = createTextarea(420);
    textarea.style.height = '120px';

    fitTextareaHeight(textarea);

    expect(textarea.style.height).toBe('422px');
  });

  it('shrinks the field back when the text is shorter', () => {
    const textarea = createTextarea(EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT);
    textarea.style.height = '600px';

    fitTextareaHeight(textarea);

    expect(textarea.style.height).toBe(`${EXECUTION_COMMENT_TEXTAREA_MIN_HEIGHT + 2}px`);
  });
});
