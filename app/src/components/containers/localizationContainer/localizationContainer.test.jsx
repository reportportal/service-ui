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

import { act } from 'react';
import { mount } from 'enzyme';
import { Provider } from 'react-redux';
import { useIntl } from 'react-intl';
import { createStore } from 'redux';
import { langReducer, setLangAction } from 'controllers/lang';
import { loadCoreMessages } from 'common/constants/coreMessages';
import { LocalizationContainer } from './localizationContainer';

jest.mock('common/polyfills', () => ({ polyfillLocales: () => Promise.resolve() }));
jest.mock('common/constants/coreMessages', () => ({ loadCoreMessages: jest.fn() }));

const CATALOGS = { en: {}, ru: { title: 'Запуски' }, es: { title: 'Lanzamientos' } };
const Title = () => <h1>{useIntl().formatMessage({ id: 'title', defaultMessage: 'Launches' })}</h1>;

describe('LocalizationContainer', () => {
  let loads;

  beforeEach(() => {
    loads = {};
    loadCoreMessages.mockImplementation(
      (lang) =>
        new Promise((resolve) => {
          loads[lang] = () =>
            act(async () => {
              resolve(CATALOGS[lang]);
              // the container waits for the polyfill too
              await Promise.resolve();
            });
        }),
    );
  });

  const setup = (extensionMessages = {}) => {
    const store = createStore((state, action) => ({
      lang: langReducer(state?.lang, action),
      plugins: state?.plugins || { uiExtensions: { extensionMessages } },
    }));
    const wrapper = mount(
      <Provider store={store}>
        <LocalizationContainer>
          <Title />
        </LocalizationContainer>
      </Provider>,
    );
    const setLang = (lang) =>
      act(() => {
        store.dispatch(setLangAction(lang));
      });
    return { getText: () => wrapper.update().text(), setLang };
  };

  test('renders the page when the messages are loaded', async () => {
    const { getText } = setup();
    expect(getText()).toBe('');

    await loads.en();

    expect(getText()).toBe('Launches');
  });

  test('keeps the current language until the messages of the new one are loaded', async () => {
    const { getText, setLang } = setup();
    await loads.en();

    setLang('ru');
    expect(getText()).toBe('Launches');

    await loads.ru();
    expect(getText()).toBe('Запуски');
  });

  test('ignores the messages of a language which is not selected any more', async () => {
    const { getText, setLang } = setup();
    await loads.en();

    setLang('ru');
    setLang('es');
    await loads.es();
    await loads.ru();

    expect(getText()).toBe('Lanzamientos');
  });

  test('puts the messages of the plugins on top of the core ones', async () => {
    const { getText, setLang } = setup({ plugin: { title: 'Plugin title' } });
    await loads.en();
    setLang('ru');
    await loads.ru();

    expect(getText()).toBe('Plugin title');
  });
});
