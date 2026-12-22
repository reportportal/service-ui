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
import { Provider } from 'react-redux';
import { createStore } from 'redux';
import { Modal } from '@reportportal/ui-kit';
import { HIDE_MODAL } from 'controllers/modal/constants';
import { PluginConfirmModal, pluginConfirmModal } from './pluginConfirmModal';

const render = (data = {}) => {
  const dispatched = [];
  const store = createStore((state = {}, action) => {
    dispatched.push(action);
    return state;
  });
  const onConfirm = jest.fn();
  const wrapper = mount(
    <Provider store={store}>
      <PluginConfirmModal
        data={{
          title: 'Uninstall Plugin',
          message: '<b>Slack</b> will be removed from this instance.',
          confirmText: 'Uninstall',
          cancelText: 'Cancel',
          onConfirm,
          ...data,
        }}
      />
    </Provider>,
  );

  return { wrapper, onConfirm, dispatched };
};

const press = (init) =>
  act(() => {
    document.dispatchEvent(new KeyboardEvent('keydown', init));
  });

const okButton = (wrapper) => wrapper.find(Modal).prop('okButton');

describe('PluginConfirmModal', () => {
  // the shared confirmation dialog sets its title in capitals; the frames do not
  test('keeps the title as written', () => {
    const { wrapper } = render();

    expect(wrapper.find(Modal).prop('title')).toBe('Uninstall Plugin');
  });

  test("the plugin's name is the bold part of the message", () => {
    const { wrapper } = render();
    const message = wrapper.find('[data-automation-id="pluginConfirmMessage"]').hostNodes();

    expect(message.find('b').text()).toBe('Slack');
    expect(message.text()).toBe('Slack will be removed from this instance.');
  });

  test('a danger action gets the red button', () => {
    const { wrapper } = render({ danger: true });

    expect(okButton(wrapper).variant).toBe('danger');
    expect(okButton(wrapper).children).toBe('Uninstall');
  });

  test('otherwise the ordinary primary one', () => {
    const { wrapper } = render({ confirmText: 'Enable' });

    expect(okButton(wrapper).variant).toBe('primary');
  });

  test('confirming closes the dialog and runs the action', () => {
    const { wrapper, onConfirm, dispatched } = render();

    okButton(wrapper).onClick();

    expect(dispatched.some(({ type }) => type === HIDE_MODAL)).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test.each([['ctrlKey'], ['metaKey']])('%s+Enter confirms like the button', (modifier) => {
    const { onConfirm, dispatched } = render();

    press({ keyCode: 13, [modifier]: true });

    expect(dispatched.some(({ type }) => type === HIDE_MODAL)).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  test('Enter alone and Escape do not confirm', () => {
    const { onConfirm } = render();

    press({ keyCode: 13 });
    press({ keyCode: 27 });

    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('stops listening once the dialog is gone', () => {
    const { wrapper, onConfirm } = render();

    wrapper.unmount();
    press({ keyCode: 13, ctrlKey: true });

    expect(onConfirm).not.toHaveBeenCalled();
  });

  test('is raised as an element carrying its data', () => {
    const data = {
      title: 'Enable Plugin',
      message: 'Slack will start working.',
      confirmText: 'Enable',
      cancelText: 'Cancel',
      onConfirm: () => {},
    };

    expect(pluginConfirmModal(data).component.props.data).toBe(data);
  });
});
