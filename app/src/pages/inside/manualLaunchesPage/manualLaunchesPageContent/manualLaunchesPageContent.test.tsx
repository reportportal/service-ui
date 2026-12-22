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

import { renderToStaticMarkup } from 'react-dom/server';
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

const renderText = (props: Partial<ManualLaunchesPageContentProps> = {}) => {
  const container = document.createElement('div');
  container.innerHTML = renderToStaticMarkup(
    <IntlProvider locale="en">
      <ManualLaunchesPageContent isLoading={false} fullLaunches={[]} {...props} />
    </IntlProvider>,
  );

  return container.textContent;
};

describe('ManualLaunchesPageContent empty states (EPMRPP-123037)', () => {
  test('shows "No Manual Launches yet" when the project has no launches', () => {
    const text = renderText();

    expect(text).toContain('No Manual Launches yet');
    expect(text).not.toContain('No results found');
  });

  test('shows "No results found" when a search or filter matches no launches', () => {
    const text = renderText({ hasActiveSearchOrFilters: true });

    expect(text).toContain('No results found');
    expect(text).toContain(NO_RESULTS_DESCRIPTION);
    expect(text).not.toContain('No Manual Launches yet');
  });

  test('shows the load error rather than "No results found" when the list failed to load', () => {
    const text = renderText({ hasActiveSearchOrFilters: true, isLoadFailed: true });

    expect(text).toContain('Failed to load launches');
    expect(text).not.toContain('No results found');
    expect(text).not.toContain('No Manual Launches yet');
  });
});
