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
import { DemoDataTab } from './demoDataTab';
import { DeleteDemoDataBlock } from './deleteDemoDataBlock';
import { GenerateDemoDataBlock } from './generateDemoDataBlock';

jest.mock('react-redux', () => ({
  ...jest.requireActual('react-redux'),
  useDispatch: () => jest.fn(),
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
});
