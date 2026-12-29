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

import { act, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { fetch } from 'common/utils/fetch';
import { avatarCache } from './avatarCache';
import { UserAvatar } from './userAvatar';

jest.mock('react-redux', () => ({ useSelector: () => null }));
jest.mock('common/utils/fetch', () => ({
  ...jest.requireActual<object>('common/utils/fetch'),
  fetch: jest.fn(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fetchMock = fetch as unknown as jest.Mock;

describe('UserAvatar', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderAvatar = async (props: ComponentProps<typeof UserAvatar>) => {
    await act(async () => {
      root.render(<UserAvatar {...props} />);
      await Promise.resolve();
    });
  };
  const getLetter = () => container.querySelector<HTMLElement>('.letter');

  beforeAll(() => {
    URL.createObjectURL = jest.fn(() => 'blob:photo');
    URL.revokeObjectURL = jest.fn();
  });

  beforeEach(() => {
    avatarCache.clear();
    container = document.createElement('div');
    root = createRoot(container);
    fetchMock.mockReset();
    fetchMock.mockRejectedValue({ status: 404 });
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows the photo of a user who has one', async () => {
    fetchMock.mockResolvedValue(new Blob(['photo'], { type: 'image/png' }));

    await renderAvatar({ userId: 3, userName: 'Andrii Bondar' });

    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:photo');
    expect(getLetter()).toBeNull();
  });

  test('shows the uppercase first letter of the name when the user has no photo', async () => {
    await renderAvatar({ userId: 3, userName: ' olena Koval' });

    expect(getLetter()?.textContent).toBe('O');
    expect(container.querySelector('img')).toBeNull();
  });

  test.each([
    [10, 'var(--rp-ui-icon-userpic-1)'],
    [2, 'var(--rp-ui-icon-userpic-3)'],
    [12, 'var(--rp-ui-icon-userpic-3)'],
    [19, 'var(--rp-ui-icon-userpic-10)'],
  ])('picks the letter color of user %i by the id', async (userId, color) => {
    await renderAvatar({ userId, userName: 'Olena Koval' });

    expect(getLetter()?.style.backgroundColor).toBe(color);
  });

  test('shows a neutral letter without a request when there is no user id', async () => {
    await renderAvatar({ userName: 'Deleted user' });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(getLetter()?.textContent).toBe('D');
    expect(getLetter()?.style.backgroundColor).toBe('var(--rp-ui-base-e-300)');
  });

  test('shows a question mark when the name is unknown', async () => {
    await renderAvatar({ userId: 3 });

    expect(getLetter()?.textContent).toBe('?');
  });

  test('shows the letter again without a request when the missing photo is cached', async () => {
    const props = { userId: 3, userName: 'Olena Koval', cache: avatarCache };
    await renderAvatar(props);
    act(() => root.unmount());
    root = createRoot(container);

    await renderAvatar(props);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getLetter()?.textContent).toBe('O');
  });

  test('replaces the letter once the user uploads a photo', async () => {
    await renderAvatar({ userId: 3, userName: 'Olena Koval', timestamp: 1 });
    expect(getLetter()).not.toBeNull();

    fetchMock.mockResolvedValue(new Blob(['photo'], { type: 'image/png' }));
    await renderAvatar({ userId: 3, userName: 'Olena Koval', timestamp: 2 });

    expect(getLetter()).toBeNull();
    expect(container.querySelector('img')?.getAttribute('src')).toBe('blob:photo');
  });
});
