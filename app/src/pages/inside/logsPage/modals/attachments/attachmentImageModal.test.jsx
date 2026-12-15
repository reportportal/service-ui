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
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { IntlProvider } from 'react-intl';
import { AttachmentImageModal } from './attachmentImageModal';

const render = (contentType) =>
  mount(
    <Provider store={createStore((state = {}) => state)}>
      <IntlProvider locale="en" onError={() => {}}>
        <AttachmentImageModal data={{ image: 'blob:image', contentType, fileName: 'image' }} />
      </IntlProvider>
    </Provider>,
  );

describe('AttachmentImageModal', () => {
  test.each(['image/png', 'image/jpeg', 'image/gif'])(
    'links a %s image to its own page',
    (contentType) => {
      const wrapper = render(contentType);

      expect(wrapper.find('a[href="blob:image"]').exists()).toBe(true);
      expect(wrapper.find('img[src="blob:image"]').exists()).toBe(true);
    },
  );

  test.each(['image/svg+xml', 'Image/SVG+XML; charset=utf-8', '', undefined])(
    'shows a %s image without a link to it',
    (contentType) => {
      const wrapper = render(contentType);

      expect(wrapper.find('a[href="blob:image"]').exists()).toBe(false);
      expect(wrapper.find('img[src="blob:image"]').exists()).toBe(true);
    },
  );
});
