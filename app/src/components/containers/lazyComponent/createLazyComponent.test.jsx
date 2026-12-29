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
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 */

/* eslint-disable react/prop-types */
import { act } from 'react';
import { mount } from 'enzyme';
import { createLazyComponent } from './createLazyComponent';

const Page = ({ title }) => <h1>{title}</h1>;
const Loading = () => <p>loading</p>;
const Failed = ({ retry }) => (
  <button type="button" onClick={retry}>
    retry
  </button>
);

describe('createLazyComponent', () => {
  const waitForLoad = async (wrapper) => {
    await act(async () => {});
    wrapper.update();
  };

  test('shows the fallback until the component is loaded', async () => {
    const LazyPage = createLazyComponent(() => Promise.resolve(Page), { Fallback: Loading });
    const wrapper = mount(<LazyPage title="logs" />);
    expect(wrapper.text()).toBe('loading');

    await waitForLoad(wrapper);

    expect(wrapper.find('h1').text()).toBe('logs');
  });

  test('renders the loaded component at once when it is mounted again', async () => {
    const load = jest.fn(() => Promise.resolve(Page));
    const LazyPage = createLazyComponent(load, { Fallback: Loading });
    await waitForLoad(mount(<LazyPage title="logs" />));

    expect(mount(<LazyPage title="launches" />).text()).toBe('launches');
    expect(load).toHaveBeenCalledTimes(1);
  });

  test('loads the component again on retry', async () => {
    const load = jest
      .fn()
      .mockRejectedValueOnce(new Error('ChunkLoadError'))
      .mockResolvedValueOnce(Page);
    const LazyPage = createLazyComponent(load, { Fallback: Loading, ErrorFallback: Failed });
    const wrapper = mount(<LazyPage title="logs" />);
    await waitForLoad(wrapper);
    expect(wrapper.text()).toBe('retry');

    wrapper.find('button').simulate('click');
    await waitForLoad(wrapper);

    expect(wrapper.find('h1').text()).toBe('logs');
  });
});
