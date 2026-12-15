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
import { IntegrationsListItem } from './integrationsListItem';

jest.mock('components/integrations/elements/pluginIcon', () => ({
  PluginIcon: () => null,
}));

const render = (description) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <IntegrationsListItem
        integrationType={{ name: 'plugin-custom', details: { name: 'Custom', description } }}
      />
    </IntlProvider>,
  );

describe('IntegrationsListItem', () => {
  test("shows the plugin's own description as text, never as markup", () => {
    const description = render(
      'Custom <img src="x" onerror="alert(1)"><script>alert(2)</script>plugin',
    ).find('p.integration-description');

    expect(description.text()).toBe('Custom plugin');
    expect(description.find('img')).toHaveLength(0);
    expect(description.find('script')).toHaveLength(0);
  });
});
