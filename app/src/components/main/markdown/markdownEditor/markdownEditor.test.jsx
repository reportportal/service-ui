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
import { IntlProvider } from 'react-intl';
import { MarkdownEditor } from './markdownEditor';

const mockCodeMirror = {
  addKeyMap: jest.fn(),
  on: jest.fn(),
  off: jest.fn(),
  focus: jest.fn(),
  setSelection: jest.fn(),
  posFromIndex: (index) => index,
};
let mockEditorValue;
const mockSetValue = jest.fn();
jest.mock('easymde', () => ({
  __esModule: true,
  default: jest.fn(({ element }) => {
    mockEditorValue = element.value;
    return {
      codemirror: mockCodeMirror,
      value: (newValue) => (newValue === undefined ? mockEditorValue : mockSetValue(newValue)),
    };
  }),
}));
const { default: EasyMDE } = jest.requireMock('easymde');
const ignoreIntlError = () => {};

const Editor = (props) => (
  <IntlProvider locale="en" onError={ignoreIntlError}>
    <MarkdownEditor {...props} />
  </IntlProvider>
);

describe('MarkdownEditor', () => {
  let container;

  beforeEach(() => {
    jest.clearAllMocks();
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  const setup = (props) => {
    const onChange = jest.fn();
    const wrapper = mount(<Editor onChange={onChange} {...props} />, { attachTo: container });
    const textarea = container.querySelector('textarea');
    const type = (value) => {
      textarea.value = value;
      wrapper.find('textarea').simulate('change', { target: textarea });
    };
    return { wrapper, textarea, type, onChange };
  };
  const waitForEditor = () => act(async () => {});

  test('starts the editor with the value', async () => {
    const manipulateEditorOutside = jest.fn();
    setup({ value: '**bold**', manipulateEditorOutside });

    await waitForEditor();

    expect(mockEditorValue).toBe('**bold**');
    expect(manipulateEditorOutside).toHaveBeenCalledWith(mockCodeMirror);
    expect(mockCodeMirror.focus).not.toHaveBeenCalled();
  });

  test('keeps the text typed before the editor is loaded, the focus and the selection', async () => {
    // the parent does not pass the new value back
    const { textarea, type, onChange } = setup({ value: 'text' });
    textarea.focus();
    type('new text');
    textarea.setSelectionRange(3, 8);

    await waitForEditor();

    expect(onChange).toHaveBeenLastCalledWith('new text');
    expect(mockEditorValue).toBe('new text');
    expect(mockCodeMirror.focus).toHaveBeenCalled();
    expect(mockCodeMirror.setSelection).toHaveBeenCalledWith(3, 8);
  });

  test('takes the value which comes before the editor is loaded', async () => {
    const { wrapper } = setup({ value: '' });
    wrapper.setProps({ value: 'loaded description' });

    await waitForEditor();

    expect(mockEditorValue).toBe('loaded description');
  });

  test('updates the editor from the props only in the controlled mode', async () => {
    const { wrapper } = setup({ value: 'text' });
    await waitForEditor();

    wrapper.setProps({ value: 'new text' });
    expect(mockSetValue).not.toHaveBeenCalled();

    wrapper.setProps({ value: 'controlled text', controlled: true });
    expect(mockSetValue).toHaveBeenCalledWith('controlled text');
  });

  test('does not start the editor after it is unmounted', async () => {
    const { wrapper } = setup({ value: 'text' });
    wrapper.unmount();

    await waitForEditor();

    expect(EasyMDE).not.toHaveBeenCalled();
  });
});
