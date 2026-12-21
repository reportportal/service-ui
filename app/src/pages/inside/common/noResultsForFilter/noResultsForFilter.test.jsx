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

import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { NoResultsForFilter } from './noResultsForFilter';

const notFoundMessage = { id: 'Test.notFound', defaultMessage: 'No results found for {filter}' };

describe('NoResultsForFilter', () => {
  // The search value comes from the page URL, so a shared link decides what is shown here.
  test('shows the search value as text', () => {
    const filter = 'x<form><input type="password"></form>';
    const wrapper = mount(
      <IntlProvider locale="en">
        <NoResultsForFilter filter={filter} notFoundMessage={notFoundMessage} />
      </IntlProvider>,
    );

    expect(wrapper.text()).toContain(`No results found for ${filter}`);
    expect(wrapper.find('form')).toHaveLength(0);
    expect(wrapper.find('input')).toHaveLength(0);
  });
});
