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

import fs from 'fs';
import path from 'path';
import { mount } from 'enzyme';
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { ActionPanel } from './actionPanel';

// Under jest every svg import resolves to one file stub, so a rendered icon cannot tell two svg
// files apart. Which file the button draws is read from the source that imports it instead.
const IMG_DIR = path.resolve(__dirname, '../../../../common/img');
const panelSource = fs.readFileSync(path.join(__dirname, 'actionPanel.jsx'), 'utf8');
const importedIcon = () => panelSource.match(/import ImportIcon from 'common\/img\/([^']+)';/)?.[1];

const render = () =>
  mount(
    <Provider store={createStore(() => ({}))}>
      <IntlProvider locale="en" onError={() => {}}>
        <ActionPanel />
      </IntlProvider>
    </Provider>,
  );

describe('ActionPanel', () => {
  // EPMRPP-124322 #1: the design's Upload Plugin icon is an outline arrow into an open tray, the
  // glyph the Test Library's Import uses, not the small filled arrow onto a line
  test('the Upload Plugin button draws the outline tray icon', () => {
    expect(importedIcon()).toBe('import-thin-inline.svg');
    expect(panelSource).toMatch(/icon: ImportIcon/);

    const icon = fs.readFileSync(path.join(IMG_DIR, importedIcon()), 'utf8');

    // the design's teal, the colour of the button's own text
    expect(icon).toMatch(/fill="#00829B"/i);
  });

  test('the button renders its icon beside the label', () => {
    const button = render().find('button').hostNodes();

    expect(button.text()).toContain('Upload Plugin');
    expect(button.find('i')).toHaveLength(1);
  });
});
