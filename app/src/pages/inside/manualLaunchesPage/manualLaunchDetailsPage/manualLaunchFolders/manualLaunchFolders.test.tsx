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
import { Provider } from 'react-redux';
import { AnyAction, createStore } from 'redux';

import { MANUAL_LAUNCH_DETAILS_PAGE } from 'controllers/pages';

import { ManualLaunchFolders } from './manualLaunchFolders';

interface ExpandedOptionsStubProps {
  onFolderClick: (folderId: number) => void;
  setAllTestCases: () => void;
}

let expandedOptionsProps: ExpandedOptionsStubProps;

jest.mock('../../../common/expandedOptions', () => ({
  ExpandedOptions: (props: ExpandedOptionsStubProps) => {
    expandedOptionsProps = props;

    return null;
  },
}));
jest.mock('../manualLaunchExecutions', () => ({ ManualLaunchExecutions: () => null }));
jest.mock('hooks/useTypedSelector', () => ({
  useManualLaunchId: () => '7',
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'prj' }),
}));
jest.mock('hooks/useFolderTreeViewMode', () => ({
  useFolderTreeViewMode: () => ({ viewMode: 'FOLDER', setViewMode: jest.fn() }),
}));
jest.mock('./useManualLaunchSearchFilteredFolders', () => ({
  useManualLaunchSearchFilteredFolders: () => ({}),
}));
jest.mock('./useUnfilteredLaunchFolders', () => ({
  useUnfilteredLaunchFolders: () => ({ folders: [], isLoading: false }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const USER_ID = 'user-1';

let container: HTMLDivElement;
let root: Root;
let dispatchedActions: AnyAction[];

const renderFolders = (query: Record<string, string> = {}) => {
  const state = {
    user: { info: { userId: USER_ID } },
    location: { payload: { launchId: '7' }, query },
    manualLaunchFolders: {
      data: { content: [{ id: 3, name: 'F3', countOfTestCases: 1, parentFolderId: null }] },
    },
  };
  const store = createStore((currentState = state, action: AnyAction) => {
    dispatchedActions.push(action);

    return currentState;
  });

  act(() => {
    root.render(
      <Provider store={store}>
        <ManualLaunchFolders />
      </Provider>,
    );
  });
};

const routeQueries = () =>
  dispatchedActions
    .filter(({ type }) => type === MANUAL_LAUNCH_DETAILS_PAGE)
    .map(({ meta }) => (meta as { query: Record<string, unknown> }).query);

const savePageSize = (size: number) =>
  localStorage.setItem(
    `${USER_ID}_settings`,
    JSON.stringify({ manualLaunchTestCaseExecutionsPageSize: size }),
  );

describe('ManualLaunchFolders page size on folder click (EPMRPP-121576)', () => {
  beforeEach(() => {
    dispatchedActions = [];
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    localStorage.clear();
  });

  test('keeps a saved page size of 100 when a folder is clicked', () => {
    savePageSize(100);
    renderFolders();

    act(() => expandedOptionsProps.onFolderClick(3));

    expect(routeQueries()).toEqual([expect.objectContaining({ offset: 0, limit: 100 })]);
  });

  test('keeps the page size of the URL when "All" is clicked', () => {
    renderFolders({ offset: '100', limit: '20' });

    act(() => expandedOptionsProps.setAllTestCases());

    expect(routeQueries()).toEqual([expect.objectContaining({ offset: 0, limit: 20 })]);
  });

  test('uses 50 when no page size is selected', () => {
    renderFolders();

    act(() => expandedOptionsProps.onFolderClick(3));

    expect(routeQueries()).toEqual([expect.objectContaining({ limit: 50 })]);
  });
});
