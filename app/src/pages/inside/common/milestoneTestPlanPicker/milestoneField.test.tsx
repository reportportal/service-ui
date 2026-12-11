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

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';

import { MilestoneField } from './milestoneField';

const mockFetch = jest.fn<Promise<unknown>, [string]>();

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useSelector: () => 'project',
}));

jest.mock('common/utils', () => ({
  ...jest.requireActual<object>('common/utils'),
  fetch: (...args: [string]) => mockFetch(...args),
}));

const EMPTY_LIST_MESSAGE = 'No milestones created yet';

describe('MilestoneField', () => {
  let container: HTMLDivElement;
  let root: Root;

  const openList = async (emptyListMessage?: string) => {
    act(() => {
      root.render(
        <MilestoneField value={null} onChange={jest.fn()} emptyListMessage={emptyListMessage} />,
      );
    });
    act(() => {
      container.querySelector<HTMLInputElement>('input')?.click();
    });
    // the options are loaded after a 200 ms debounce
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 300);
      });
    });
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    mockFetch.mockResolvedValue({ content: [], page: { totalElements: 0 } });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test.each([
    { case: 'the given message', message: EMPTY_LIST_MESSAGE, text: EMPTY_LIST_MESSAGE },
    { case: 'the ui-kit text without a message', message: undefined, text: 'No available options' },
  ])('an empty Milestone list shows $case', async ({ message, text }) => {
    await openList(message);

    expect(document.querySelector('[class*="empty-list-message"]')?.textContent).toBe(text);
  });
});
