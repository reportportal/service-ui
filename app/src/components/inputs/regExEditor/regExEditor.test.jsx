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
import { RegExEditor } from './regExEditor';

jest.mock('./regExpCodeMirror', () => {
  const createCodeMirror = (textarea) => {
    let value = textarea.value;
    const handlers = {};
    return {
      on: (event, handler) => {
        handlers[event] = handler;
      },
      emit: (event, ...args) => handlers[event](...args),
      getValue: () => value,
      setValue: jest.fn((newValue) => {
        value = newValue;
      }),
      focus: jest.fn(),
      setSelection: jest.fn(),
      posFromIndex: (index) => index,
    };
  };
  return { CodeMirror: { fromTextArea: jest.fn(createCodeMirror) } };
});
const { CodeMirror } = jest.requireMock('./regExpCodeMirror');

describe('RegExEditor', () => {
  let container;

  beforeEach(() => {
    CodeMirror.fromTextArea.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  const setup = (props) => {
    const onChange = jest.fn();
    const onBlur = jest.fn();
    const wrapper = mount(<RegExEditor onChange={onChange} onBlur={onBlur} {...props} />, {
      attachTo: container,
    });
    const textarea = container.querySelector('textarea');
    const type = (value) => {
      textarea.value = value;
      wrapper.find('textarea').simulate('change', { target: textarea });
    };
    return { wrapper, textarea, type, onChange, onBlur };
  };
  const waitForEditor = () => act(async () => {});
  const getEditor = () => CodeMirror.fromTextArea.mock.results[0].value;

  test('keeps the text typed, the focus and the selection of the textarea', async () => {
    const { textarea, type, onChange } = setup({ value: 'a' });
    textarea.focus();
    type('a.*b');
    textarea.setSelectionRange(1, 3);

    await waitForEditor();

    expect(onChange).toHaveBeenLastCalledWith('a.*b');
    expect(getEditor().getValue()).toBe('a.*b');
    expect(getEditor().focus).toHaveBeenCalled();
    expect(getEditor().setSelection).toHaveBeenCalledWith(1, 3);
  });

  test('does not take the focus when the textarea is not focused', async () => {
    setup({ value: 'a' });

    await waitForEditor();

    expect(getEditor().focus).not.toHaveBeenCalled();
  });

  test('does not report the blur of the textarea replaced by the editor', async () => {
    const { wrapper, onBlur } = setup({ value: 'a' });
    wrapper.find('textarea').simulate('blur');
    expect(onBlur).toHaveBeenCalledTimes(1);

    await waitForEditor();
    wrapper.find('textarea').simulate('blur');

    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  test('waits for the end of the text composition', async () => {
    const { wrapper } = setup({ value: '' });
    wrapper.find('textarea').simulate('compositionstart');
    await waitForEditor();
    expect(CodeMirror.fromTextArea).not.toHaveBeenCalled();

    wrapper.find('textarea').simulate('compositionend');
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve);
      });
    });

    expect(CodeMirror.fromTextArea).toHaveBeenCalledTimes(1);
  });
});
