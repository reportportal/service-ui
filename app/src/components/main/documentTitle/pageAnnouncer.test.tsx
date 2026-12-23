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
import { useSelector } from 'react-redux';
import { ANNOUNCE_DELAY, PageAnnouncer } from './pageAnnouncer';

jest.mock('react-redux', () => ({ useSelector: jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const useSelectorMock = useSelector as unknown as jest.Mock;

describe('PageAnnouncer', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderWith = (pathname: string, message: string) => {
    useSelectorMock.mockReturnValue(pathname);
    act(() => {
      root.render(<PageAnnouncer message={message} />);
    });
  };
  const wait = (ms = ANNOUNCE_DELAY) => act(() => jest.advanceTimersByTime(ms));
  const getRegion = () => container.querySelector('[role="status"]');

  beforeEach(() => {
    jest.useFakeTimers();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
  });

  test('is a polite live region', () => {
    renderWith('/launches/all', 'Automated Launches, Quality Hub');

    expect(getRegion().getAttribute('aria-live')).toBe('polite');
    expect(getRegion().getAttribute('aria-atomic')).toBe('true');
  });

  test('does not announce the first page', () => {
    renderWith('/launches/all', 'Automated Launches, Quality Hub');
    wait();

    expect(getRegion().textContent).toBe('');
  });

  test('announces new page after navigation, with the name loaded later', () => {
    renderWith('/launches/all', 'Automated Launches, Quality Hub');
    renderWith('/launches/all/71', 'Automated Launches, Quality Hub');
    wait(ANNOUNCE_DELAY / 2);
    renderWith('/launches/all/71', 'Smoke #5, Quality Hub');
    wait(ANNOUNCE_DELAY / 2);

    expect(getRegion().textContent).toBe('');

    wait();

    expect(getRegion().textContent).toBe('Smoke #5, Quality Hub');
  });

  test('does not announce title change on the same page', () => {
    renderWith('/launches/all', 'Automated Launches, Quality Hub');
    renderWith('/launches/all', 'Автоматические запуски, Quality Hub');
    wait();

    expect(getRegion().textContent).toBe('');
  });

  test('announces the same text again for another page', () => {
    renderWith('/a', 'Launches');
    renderWith('/b', 'Filters');
    wait();
    renderWith('/c', 'Filters');
    wait();

    expect(getRegion().textContent).toBe('Filters ');
  });
});
