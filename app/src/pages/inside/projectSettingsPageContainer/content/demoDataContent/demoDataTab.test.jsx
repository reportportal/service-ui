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
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { fetch } from 'common/utils';
import { SHOW_MODAL } from 'controllers/modal';
import { DemoDataTab } from './demoDataTab';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';
import { GenerateDemoDataBlock } from './generateDemoDataBlock';

const mockDispatch = jest.fn();

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));
jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => mockDispatch,
  useSelector: () => 'demo_project',
}));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));

const render = () =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <DemoDataTab />
    </IntlProvider>,
  );

describe('DemoDataTab', () => {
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

  test('lists the kept objects with their reasons after a delete, until demo data is generated again', () => {
    const wrapper = render();
    const kept = ["TMS plan 'Release 1': has runs outside the pack"];

    act(() => {
      wrapper.find(DeleteDemoDataBlock).prop('onDelete')(kept);
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="keptDemoData"]').first().text()).toContain(kept[0]);

    act(() => {
      wrapper.find(GenerateDemoDataBlock).prop('onSuccess')();
    });
    wrapper.update();

    expect(wrapper.find('[data-automation-id="keptDemoData"]')).toHaveLength(0);
  });

  describe('while one action runs, both buttons are disabled', () => {
    const pending = () => {
      let resolve;
      fetch.mockReturnValue(
        new Promise((done) => {
          resolve = done;
        }),
      );
      return (value) => resolve(value);
    };
    const buttons = (wrapper) => {
      wrapper.update();
      const generate = wrapper.find(GenerateDemoDataBlock).find('button').first();
      const remove = wrapper.find('button[data-automation-id="deleteDemoDataButton"]');
      return [generate.prop('disabled'), remove.prop('disabled')];
    };

    beforeEach(() => {
      mockDispatch.mockReset();
      fetch.mockReset();
    });

    test('generate', async () => {
      const finish = pending();
      const wrapper = render();

      await act(async () => {
        wrapper.find(GenerateDemoDataBlock).find('button').first().simulate('click');
      });

      expect(buttons(wrapper)).toEqual([true, true]);
      expect(wrapper.text()).toContain('Data generation has been started');

      await act(async () => {
        finish({ launchIds: [], dashboardId: 1 });
      });

      expect(buttons(wrapper)).toEqual([false, false]);
    });

    test('delete', async () => {
      const finish = pending();
      const wrapper = render();

      wrapper.find('button[data-automation-id="deleteDemoDataButton"]').simulate('click');
      const [showModal] = mockDispatch.mock.calls.filter(([action]) => action.type === SHOW_MODAL);
      await act(async () => {
        showModal[0].payload.activeModal.component.props.onConfirm();
      });

      expect(buttons(wrapper)).toEqual([true, true]);

      await act(async () => {
        finish({ launches: 1, tms: {}, kept: [] });
      });

      expect(buttons(wrapper)).toEqual([false, false]);
    });
  });
});
