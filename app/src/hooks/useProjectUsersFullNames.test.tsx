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
import { createRoot, Root } from 'react-dom/client';

import { fetch } from 'common/utils';

import { useProjectUsersFullNames } from './useProjectUsersFullNames';

jest.mock('react-redux', () => ({ useSelector: () => 'project_key' }));
jest.mock('controllers/project', () => ({ projectKeySelector: jest.fn() }));
jest.mock('common/urls', () => ({
  URLS: { projectUsers: (key: string) => `project/${key}/users` },
}));
jest.mock('common/utils', () => ({ fetch: jest.fn() }));

const fetchMock = fetch as unknown as jest.Mock;

const Names = ({ logins }: { logins: string[] }) => (
  <>{JSON.stringify(useProjectUsersFullNames(logins))}</>
);

describe('useProjectUsersFullNames', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = async (logins: string[]) => {
    await act(async () => {
      root.render(<Names logins={logins} />);
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    root = createRoot(container);
    fetchMock.mockReset();
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('requests each login once and returns full names by user id', async () => {
    fetchMock.mockResolvedValue({ content: [{ id: 1, fullName: 'John' }] });

    await render(['b@mail.com', 'a@mail.com', 'b@mail.com']);
    await render(['a@mail.com', 'b@mail.com']);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('project/project_key/users', {
      params: { 'filter.in.user': 'a@mail.com,b@mail.com', 'page.size': 2 },
    });
    expect(container.textContent).toBe('{"1":"John"}');
  });

  test('returns no names when the request fails', async () => {
    fetchMock.mockRejectedValue(new Error('403'));

    await render(['a@mail.com']);

    expect(container.textContent).toBe('{}');
  });

  test('sends no request without logins', async () => {
    await render([]);

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
