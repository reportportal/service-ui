/*
 * Copyright 2022 EPAM Systems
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
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { fetch } from 'common/utils';
import { SHOW_MODAL } from 'controllers/modal';
import { setDemoDataKeptAction } from 'controllers/demoData';
import { DemoDataTab } from './demoDataTab';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';
import { GenerateDemoDataBlock } from './generateDemoDataBlock';
import { createDemoDataTestStore } from './testStore';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));

let testStore;

const render = () =>
  mount(
    <Provider store={testStore.store}>
      <IntlProvider locale="en" onError={() => {}}>
        <DemoDataTab />
      </IntlProvider>
    </Provider>,
  );

// a request that ends when the test says so
const pending = () => {
  let resolve;
  let reject;
  fetch.mockReturnValueOnce(
    new Promise((done, fail) => {
      resolve = done;
      reject = fail;
    }),
  );
  return { finish: (value) => resolve(value), fail: (error) => reject(error) };
};

const generateButton = (wrapper) => wrapper.find(GenerateDemoDataBlock).find('button').first();
const deleteButton = (wrapper) => wrapper.find('button[data-automation-id="deleteDemoDataButton"]');
const buttons = (wrapper) => {
  wrapper.update();
  return [generateButton(wrapper).prop('disabled'), deleteButton(wrapper).prop('disabled')];
};

// opens the delete dialog and returns its confirm handler, to call later
const openDeleteDialog = (wrapper) => {
  deleteButton(wrapper).simulate('click');
  const dialogs = testStore.dispatched(SHOW_MODAL);
  return dialogs[dialogs.length - 1].payload.activeModal.component.props.onConfirm;
};

const startGenerate = async (wrapper) => {
  await act(async () => {
    generateButton(wrapper).simulate('click');
  });
};

describe('DemoDataTab', () => {
  beforeEach(() => {
    testStore = createDemoDataTestStore();
    fetch.mockReset();
  });

  test('describes the generated data and that it is generated once', () => {
    const text = render().text();

    expect(text).toContain('Launches with test results');
    expect(text).toContain('A dashboard with widgets and a filter');
    expect(text).toContain('A pattern rule, with pattern analysis turned on for the project');
    expect(text).toContain('Test management data: test cases, a milestone, a test plan and runs');
    expect(text).toContain('To generate it again, delete it first.');
    expect(text).not.toContain('remove it manually');
  });

  test('offers delete next to generate', () => {
    const wrapper = render();

    expect(wrapper.find(GenerateDemoDataBlock).find(DeleteDemoDataBlock)).toHaveLength(1);
  });

  test('lists the kept objects after a delete, also after the page is opened again, until demo data is generated again', async () => {
    const kept = ["TMS plan 'Release 1': has runs outside the pack"];
    fetch.mockResolvedValueOnce({ launches: 1, tms: {}, kept });
    let wrapper = render();

    await act(async () => {
      openDeleteDialog(wrapper)();
    });
    wrapper.unmount();
    wrapper = render();

    expect(wrapper.find('[data-automation-id="keptDemoData"]').first().text()).toContain(kept[0]);

    fetch.mockResolvedValueOnce({});
    await startGenerate(wrapper);
    wrapper.update();

    expect(wrapper.find('[data-automation-id="keptDemoData"]')).toHaveLength(0);
  });

  describe('while one action runs, both buttons are disabled', () => {
    test('generate', async () => {
      const request = pending();
      const wrapper = render();

      await startGenerate(wrapper);

      expect(buttons(wrapper)).toEqual([true, true]);
      expect(wrapper.text()).toContain('Data generation has been started');

      await act(async () => {
        request.finish({});
      });

      expect(buttons(wrapper)).toEqual([false, false]);
    });

    test('delete', async () => {
      const request = pending();
      const wrapper = render();

      await act(async () => {
        openDeleteDialog(wrapper)();
      });

      expect(buttons(wrapper)).toEqual([true, true]);

      await act(async () => {
        request.finish({ launches: 1, tms: {}, kept: [] });
      });

      expect(buttons(wrapper)).toEqual([false, false]);
    });

    test('and they are enabled again when the request fails', async () => {
      const request = pending();
      const wrapper = render();

      await startGenerate(wrapper);
      await act(async () => {
        request.fail({ message: 'Unclassified error', status: 500 });
      });

      expect(buttons(wrapper)).toEqual([false, false]);
    });
  });

  describe('after the page is left and opened again before the request ends', () => {
    test('generate: both buttons stay disabled and the progress is shown', async () => {
      const request = pending();
      let wrapper = render();

      await startGenerate(wrapper);
      wrapper.unmount();
      wrapper = render();

      expect(buttons(wrapper)).toEqual([true, true]);
      expect(wrapper.text()).toContain('Data generation has been started');

      await act(async () => {
        request.finish({});
      });

      expect(buttons(wrapper)).toEqual([false, false]);
      expect(wrapper.text()).not.toContain('Data generation has been started');
    });

    test('delete: both buttons stay disabled', async () => {
      const request = pending();
      let wrapper = render();

      await act(async () => {
        openDeleteDialog(wrapper)();
      });
      wrapper.unmount();
      wrapper = render();

      expect(buttons(wrapper)).toEqual([true, true]);

      await act(async () => {
        request.finish({ launches: 1, tms: {}, kept: [] });
      });

      expect(buttons(wrapper)).toEqual([false, false]);
    });

    test('a request that ends while the page is closed still ends in the store', async () => {
      const request = pending();
      let wrapper = render();

      await startGenerate(wrapper);
      wrapper.unmount();
      await act(async () => {
        request.finish({});
      });
      wrapper = render();

      expect(buttons(wrapper)).toEqual([false, false]);
    });
  });

  describe('only one request runs in a project', () => {
    test('a second generate click starts no request', async () => {
      pending();
      const wrapper = render();
      const button = generateButton(wrapper);

      await act(async () => {
        button.simulate('click');
        button.simulate('click');
      });

      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('a delete confirmed in a dialog opened before a generate started is not sent', async () => {
      pending();
      const wrapper = render();
      const confirmDelete = openDeleteDialog(wrapper);

      await startGenerate(wrapper);
      await act(async () => {
        confirmDelete();
      });

      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0][1].method).toBe('POST');
    });

    test('another project is not blocked, and its state is its own', async () => {
      const request = pending();
      const wrapper = render();

      await startGenerate(wrapper);
      act(() => {
        testStore.openProject('other_project');
        testStore.store.dispatch(
          setDemoDataKeptAction({ projectKey: 'demo_project', kept: ['kept in demo_project'] }),
        );
      });

      expect(buttons(wrapper)).toEqual([false, false]);
      expect(wrapper.find('[data-automation-id="keptDemoData"]')).toHaveLength(0);

      await act(async () => {
        request.finish({});
      });

      // the request was sent for the project it was started in
      expect(fetch.mock.calls[0][0]).toBe('../api/v1/demo/demo_project/generate');
    });
  });
});
