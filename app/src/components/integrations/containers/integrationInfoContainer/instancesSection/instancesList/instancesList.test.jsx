/*
 * Copyright 2019 EPAM Systems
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
import { InstancesList } from './instancesList';

const CREATED = Date.UTC(2026, 11, 22, 12);

const render = async (locale, messages = {}, item = {}) => {
  let wrapper;
  await act(async () => {
    wrapper = mount(
      <IntlProvider locale={locale} messages={messages} onError={() => {}}>
        <InstancesList
          title="Global integrations"
          items={[{ id: 7, name: 'Jira main', creator: 'admin', creationDate: CREATED, ...item }]}
          onItemClick={() => {}}
        />
      </IntlProvider>,
    );
  });
  wrapper.update();

  return wrapper.find('.creation-info').text();
};

describe('InstancesList creation line', () => {
  test('English reads as before', async () => {
    expect(await render('en')).toBe('admin on Dec 22, 2026');
  });

  // QA: the card said "admin on Dec 22, 2026" on a Russian page
  test('the date and the joining word follow the app language', async () => {
    const line = await render('ru', {
      'IntegrationsDescription.integrationCreatedByOn': '{creator}, {creationInfo}',
    });
    const date = new Intl.DateTimeFormat('ru', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(CREATED);

    expect(line).toBe(`admin, ${date}`);
    expect(line).not.toMatch(/Dec| on /);
  });

  test('a card with no date says only who created it', async () => {
    expect(await render('en', {}, { creationDate: null })).toBe('admin');
  });
});
