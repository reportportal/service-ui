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
import { Provider } from 'react-redux';
import { createStore } from 'redux';

import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { DEFAULT_TEST_CASE_SORTING } from 'controllers/testCase/sorting';
import { SelectedTestCaseRow } from 'pages/inside/common/testCaseList/types';
import { TestCase } from 'types/testCase';
import { Page } from 'types/common';

import { AllTestCasesPage } from './allTestCasesPage';

interface TestCaseListStubProps {
  selectedRowIds: number[];
  handleSelectedRows: (rows: SelectedTestCaseRow[]) => void;
}

let testCaseListProps: TestCaseListStubProps;

jest.mock('pages/inside/common/testCaseList', () => ({
  TestCaseList: (props: TestCaseListStubProps) => {
    testCaseListProps = props;

    return null;
  },
}));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));
jest.mock('pages/inside/common/testCaseList/useURLBoundPagination', () => ({
  useURLBoundPagination: () => ({
    setPageNumber: jest.fn(),
    setPageSize: jest.fn(),
    resetToFirstPage: jest.fn(),
    captions: {},
    activePage: 1,
    pageSize: 20,
    totalPages: 1,
  }),
}));
jest.mock('hooks/useTypedSelector', () => ({
  useProjectDetails: () => ({ organizationSlug: 'org', projectSlug: 'prj' }),
}));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestCases: true }),
}));
jest.mock('hooks/useHasTestPlans', () => ({ useHasTestPlans: () => ({ hasTestPlans: true }) }));
jest.mock('../addTestCasesToTestPlanModal/useAddTestCasesToTestPlanModal', () => ({
  useAddTestCasesToTestPlanModal: () => ({ openModal: jest.fn() }),
}));
jest.mock('../addToLaunchModal', () => ({ useAddToLaunchModal: () => ({ openModal: jest.fn() }) }));
jest.mock('../moveTestCaseModal', () => ({ useMoveTestCaseModal: () => ({ openModal: jest.fn() }) }));
jest.mock('./batchDuplicateTestCasesModal', () => ({
  useBatchDuplicateTestCasesModal: () => ({ openModal: jest.fn() }),
}));
jest.mock('./batchDeleteTestCasesModal', () => ({
  useBatchDeleteTestCasesModal: () => ({ openModal: jest.fn() }),
}));
jest.mock('./batchEditTagsModal', () => ({
  useBatchEditTagsModal: () => ({ openModal: jest.fn() }),
}));
jest.mock('./changePriorityModal', () => ({ CHANGE_PRIORITY_MODAL_KEY: 'changePriorityModal' }));

interface Location {
  payload: { testCasePageRoute?: string };
  query: Record<string, string>;
}

interface TestFolder {
  id: number;
  name: string;
}

interface State {
  location: Location;
  testCase: { folders: { data: TestFolder[] } };
}

const SET_STATE = 'SET_STATE';

// Root (1) > Child (3); Other root (4).
const initialFolders = [
  { id: 1, name: 'Root' },
  { id: 3, name: 'Child' },
  { id: 4, name: 'Other root' },
];

const createTestStore = (location: Location) => {
  const initialState: State = { location, testCase: { folders: { data: initialFolders } } };

  return createStore(
    (state: State = initialState, action: { type: string; state?: Partial<State> }): State =>
      action.type === SET_STATE ? { ...state, ...action.state } : state,
  );
};

const testCases = [{ id: 1 }, { id: 2 }] as TestCase[];
const pageData: Page = { number: 1, size: 20, totalElements: 0, totalPages: 1 };
const folderLocation = { payload: { testCasePageRoute: 'folder/1' }, query: { limit: '20' } };

let container: HTMLDivElement;
let root: Root;
let store: ReturnType<typeof createTestStore>;

const renderPage = (isSubfoldersList: boolean) => {
  act(() => {
    root.render(
      <Provider store={store}>
        <IntlProvider locale="en">
          <AllTestCasesPage
            testCases={testCases}
            testCasesPageData={pageData}
            isLoading={false}
            instanceKey={TMS_INSTANCE_KEY.TEST_CASE}
            isSubfoldersList={isSubfoldersList}
            sorting={DEFAULT_TEST_CASE_SORTING}
            onSortingChange={jest.fn()}
          />
        </IntlProvider>
      </Provider>,
    );
  });
};

const selectRow = () => {
  act(() => testCaseListProps.handleSelectedRows([{ id: 2, folderId: 3 }]));
};

const setState = (state: Partial<State>) => {
  act(() => {
    store.dispatch({ type: SET_STATE, state });
  });
};

const deleteFolders = (deletedFolderIds: number[]) =>
  initialFolders.filter(({ id }) => !deletedFolderIds.includes(id));

describe('AllTestCasesPage selection', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    store = createTestStore(folderLocation);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test.each([
    ['leaving', true, false],
    ['entering', false, true],
  ])('clears the selection when %s the subfolders list', (_, isBefore, isAfter) => {
    renderPage(isBefore);
    selectRow();
    expect(testCaseListProps.selectedRowIds).toEqual([2]);

    renderPage(isAfter);

    expect(testCaseListProps.selectedRowIds).toEqual([]);
  });

  test('keeps the selection when the list mode does not change', () => {
    renderPage(false);
    selectRow();

    renderPage(false);

    expect(testCaseListProps.selectedRowIds).toEqual([2]);
  });

  test('keeps the selection when the page changes', () => {
    renderPage(true);
    selectRow();

    setState({ location: { ...folderLocation, query: { limit: '20', offset: '20' } } });

    expect(testCaseListProps.selectedRowIds).toEqual([2]);
  });

  test('clears the selection when the folder changes', () => {
    renderPage(true);
    selectRow();

    setState({ location: { ...folderLocation, payload: { testCasePageRoute: 'folder/4' } } });

    expect(testCaseListProps.selectedRowIds).toEqual([]);
  });

  test('drops the selected test cases of a deleted subfolder and keeps the rest', () => {
    renderPage(true);
    act(() =>
      testCaseListProps.handleSelectedRows([
        { id: 1, folderId: 1 },
        { id: 2, folderId: 3 },
      ]),
    );

    setState({ testCase: { folders: { data: deleteFolders([3]) } } });

    expect(testCaseListProps.selectedRowIds).toEqual([1]);
  });

  test('keeps the selection when a folder outside it is deleted', () => {
    renderPage(true);
    selectRow();

    setState({ testCase: { folders: { data: deleteFolders([4]) } } });

    expect(testCaseListProps.selectedRowIds).toEqual([2]);
  });

  test('clears the selection when the folder changes as one of its subfolders is deleted', () => {
    renderPage(true);
    act(() =>
      testCaseListProps.handleSelectedRows([
        { id: 1, folderId: 1 },
        { id: 2, folderId: 3 },
      ]),
    );

    setState({
      location: { ...folderLocation, payload: { testCasePageRoute: 'folder/4' } },
      testCase: { folders: { data: deleteFolders([3]) } },
    });

    expect(testCaseListProps.selectedRowIds).toEqual([]);
  });
});
