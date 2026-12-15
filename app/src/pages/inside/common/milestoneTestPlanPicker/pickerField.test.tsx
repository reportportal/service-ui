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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import { PickerField } from './pickerField';

// The real ui-kit autocomplete: these checks are about the DOM it renders.
describe('PickerField', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = async (disabled: boolean) => {
    // floating-ui positions the menu after mount
    await act(async () => {
      root.render(
        <PickerField
          label="Milestone"
          placeholder="Select the Milestone"
          value={null}
          onChange={jest.fn()}
          getURI={() => ''}
          disabled={disabled}
        />,
      );
      await new Promise((resolve) => {
        setTimeout(resolve, 0);
      });
    });
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('names the input by its label and marks it as required', async () => {
    await render(false);

    const input = container.querySelector('input');
    const label = container.querySelector('label');

    expect(label?.id).toBeTruthy();
    expect(input?.getAttribute('aria-labelledby')).toBe(label?.id);
    expect(input?.getAttribute('aria-required')).toBe('true');
  });

  test.each([true, false])('disables the input and the dropdown button: %s', async (disabled) => {
    await render(disabled);

    const toggle = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Toggle dropdown"]',
    );

    expect(toggle).not.toBeNull();
    expect(toggle?.matches(':disabled')).toBe(disabled);
    expect(container.querySelector('input')?.matches(':disabled')).toBe(disabled);
  });
});
