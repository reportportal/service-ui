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
import { IntlProvider } from 'react-intl';

import {
  ManualLaunchesPageContent,
  ManualLaunchesPageContentProps,
} from './manualLaunchesPageContent';

jest.mock('../emptyState/manualLaunchesEmptyState', () => ({
  ManualLaunchesEmptyState: () => <div>No Manual Launches yet</div>,
}));
jest.mock('../manualLaunchesList', () => ({
  ManualLaunchesList: () => <div>Launches list</div>,
}));

const NO_RESULTS_DESCRIPTION =
  "Your search or filter criteria didn't match any results. Please try different keywords or adjust your filter settings.";

describe('ManualLaunchesPageContent empty states (EPMRPP-123037)', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  const render = (props: Partial<ManualLaunchesPageContentProps> = {}) => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <ManualLaunchesPageContent isLoading={false} fullLaunches={[]} {...props} />
        </IntlProvider>,
      );
    });
  };

  test('shows "No Manual Launches yet" when the project has no launches', () => {
    render();

    expect(container.textContent).toContain('No Manual Launches yet');
    expect(container.textContent).not.toContain('No results found');
  });

  test('shows "No results found" when a search or filter matches no launches', () => {
    render({ hasActiveSearchOrFilters: true });

    expect(container.textContent).toContain('No results found');
    expect(container.textContent).toContain(NO_RESULTS_DESCRIPTION);
    expect(container.textContent).not.toContain('No Manual Launches yet');
  });

  test('shows the load error rather than "No results found" when the list failed to load', () => {
    render({ hasActiveSearchOrFilters: true, isLoadFailed: true });

    expect(container.textContent).toContain('Failed to load launches');
    expect(container.textContent).not.toContain('No results found');
    expect(container.textContent).not.toContain('No Manual Launches yet');
  });
});
