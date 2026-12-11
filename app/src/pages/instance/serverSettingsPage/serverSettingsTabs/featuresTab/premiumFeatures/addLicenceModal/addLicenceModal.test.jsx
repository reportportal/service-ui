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
import { IntlProvider } from 'react-intl';
import { Modal } from '@reportportal/ui-kit';
import { MARKETPLACE_LICENCE_MAX_LENGTHS } from 'controllers/plugins/constants';
import { AddLicenceModal, addLicenceModal, isBase64Shaped } from './addLicenceModal';

// 44 base64 characters: what a 32-byte Ed25519 seed encodes to
const GOOD_KEY = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
const SERVER_MESSAGE =
  "Error in handled Request. Please, check specified parameters: 'the licence private key decodes to 16 bytes; an Ed25519 private key is 32 or 64'";

const SET_LICENCE_STATE = 'test/setLicenceState';

const mounted = [];

afterEach(() => {
  // a dialog left mounted would keep its window listeners, and leak them into the next test
  mounted.splice(0).forEach((wrapper) => wrapper.unmount());
  document.body.innerHTML = '';
});

const render = ({ onSubmit = () => {}, licence = {}, attach = false } = {}) => {
  const initial = { plugins: { marketplaceLicence: { loading: false, rejection: null, ...licence } } };
  // the licence slice is set directly, the way the save saga would leave it
  const store = createStore((state = initial, action) =>
    action.type === SET_LICENCE_STATE
      ? {
          ...state,
          plugins: { marketplaceLicence: { ...state.plugins.marketplaceLicence, ...action.payload } },
        }
      : state,
  );
  const dispatchSpy = jest.spyOn(store, 'dispatch');
  const wrapper = mount(
    <Provider store={store}>
      <IntlProvider locale="en" onError={() => {}}>
        <AddLicenceModal data={{ onSubmit }} />
      </IntlProvider>
    </Provider>,
    attach ? { attachTo: document.body.appendChild(document.createElement('div')) } : undefined,
  );
  mounted.push(wrapper);

  const field = (id) => wrapper.find(`[data-automation-id="${id}"]`).first();
  const type = (id, value) => {
    act(() => {
      field(id).prop('onChange')({ target: { value } });
    });
    wrapper.update();
  };
  const blur = (id) => {
    act(() => {
      field(id).prop('onBlur')();
    });
    wrapper.update();
  };
  const okButton = () => wrapper.find(Modal).first().prop('okButton');
  const add = () => {
    act(() => {
      okButton().onClick();
    });
    wrapper.update();
  };
  const setLicence = (payload) => {
    act(() => {
      store.dispatch({ type: SET_LICENCE_STATE, payload });
    });
    wrapper.update();
  };

  return { wrapper, field, type, blur, okButton, add, setLicence, dispatchSpy };
};

const fill = (r, { customerId = 'acme-corp', key = GOOD_KEY } = {}) => {
  r.type('customerIdField', customerId);
  r.type('licenceKeyField', key);
};

describe('isBase64Shaped', () => {
  // The service decides whether the value is a usable Ed25519 key; this catches a paste that
  // picked up stray characters or line breaks, and claims nothing else.
  test.each([
    ['plain base64', 'QUJDREVGR0hJSktM', true],
    ['one pad character', 'QUJDREVGR0hJSkt=', true],
    ['two pad characters', 'QUJDREVGR0hJSg==', true],
    ['the full alphabet', 'ab+/YZ09ABcdEFgh', true],
    ['a character outside the alphabet', 'QUJDREVGR0hJSkt*', false],
    ['padding in the middle', 'QUJD=EVGR0hJSktM', false],
    ['three pad characters', 'QUJDREVGR0hJS===', false],
    ['a line break inside', 'QUJDREVG\nR0hJSktM', false],
    ['empty', '', false],
  ])('%s', (_, value, expected) => {
    expect(isBase64Shaped(value)).toBe(expected);
  });

  test('a PEM block is not a base64 key', () => {
    expect(isBase64Shaped('-----BEGIN PRIVATE KEY-----')).toBe(false);
  });
});

describe('AddLicenceModal', () => {
  test('is the new 480px dialog', () => {
    const { wrapper } = render();
    const modal = wrapper.find(Modal).first();

    expect(modal).toHaveLength(1);
    // the kit's default size is the 480px, radius 16 window
    expect(modal.prop('size')).toBeUndefined();
  });

  test('is raised under its own id, so the save can tell whether it is still open', () => {
    expect(addLicenceModal({ onSubmit: () => {} }).id).toBe('addLicenceModal');
  });

  // the key is one line of base64, so the field is a single-line input
  test('the key field is a single-line input', () => {
    const { wrapper } = render();

    expect(wrapper.find('input[data-automation-id="licenceKeyField"]')).toHaveLength(1);
    expect(wrapper.find('textarea')).toHaveLength(0);
  });

  test('it sets the expectation before the admin commits', () => {
    const notice = render().wrapper.find('[data-automation-id="licenceNotice"]').first().text();

    expect(notice).toContain('How the license is used');
    expect(notice).toContain('when you install or upgrade a premium plugin');
  });

  describe('Add, validation and the disabled state', () => {
    test('Add is enabled before anything is typed', () => {
      expect(render().okButton().disabled).toBe(false);
    });

    test('pressing it on empty fields marks both and sends nothing', () => {
      const onSubmit = jest.fn();
      const r = render({ onSubmit });
      r.add();

      expect(onSubmit).not.toHaveBeenCalled();
      expect(r.field('customerIdField').prop('touched')).toBe(true);
      expect(r.field('customerIdField').prop('error')).toBe('Field is required');
      expect(r.field('licenceKeyField').prop('touched')).toBe(true);
      expect(r.field('licenceKeyField').prop('error')).toBe('Field is required');
    });

    test('after a failed press Add stays disabled until the fields pass', () => {
      const r = render();
      r.add();

      expect(r.okButton().disabled).toBe(true);

      r.type('customerIdField', 'acme-corp');
      expect(r.okButton().disabled).toBe(true);

      r.type('licenceKeyField', GOOD_KEY);
      expect(r.okButton().disabled).toBe(false);
    });

    test('a valid pair is handed over trimmed, and the dialog is not closed by itself', () => {
      const onSubmit = jest.fn();
      const r = render({ onSubmit });
      fill(r, { customerId: '  acme-corp  ', key: `  ${GOOD_KEY}  ` });
      r.add();

      expect(onSubmit).toHaveBeenCalledWith({ customerId: 'acme-corp', privateKey: GOOD_KEY });
      expect(r.dispatchSpy).not.toHaveBeenCalledWith({ type: 'hideModal' });
    });

    test('whitespace alone is not a value', () => {
      const onSubmit = jest.fn();
      const r = render({ onSubmit });
      fill(r, { customerId: '   ', key: '   ' });
      r.add();

      expect(onSubmit).not.toHaveBeenCalled();
    });

    test('Add is held while the save is in flight', () => {
      expect(render({ licence: { loading: true } }).okButton().disabled).toBe(true);
    });

    test('values longer than the endpoint accepts are stopped here', () => {
      const onSubmit = jest.fn();
      const r = render({ onSubmit });
      fill(r, {
        customerId: 'a'.repeat(MARKETPLACE_LICENCE_MAX_LENGTHS.customerId + 1),
        key: 'A'.repeat(MARKETPLACE_LICENCE_MAX_LENGTHS.privateKey + 4),
      });
      r.add();

      expect(onSubmit).not.toHaveBeenCalled();
      expect(r.field('customerIdField').prop('error')).toContain('255');
      expect(r.field('licenceKeyField').prop('error')).toContain('512');
    });

    test('Cancel and the close icon close the dialog', () => {
      const r = render();
      act(() => {
        r.wrapper.find(Modal).first().prop('onClose')();
      });

      expect(r.dispatchSpy).toHaveBeenCalledWith({ type: 'hideModal' });
    });
  });

  // M1: a refusal must land under the key field of the open dialog, so nothing closes it mid-save
  describe('while the save is in flight the dialog cannot be closed', () => {
    const headerButton = () => document.querySelector('[tabindex] > :first-child button');
    const renderSaving = () => render({ licence: { loading: true }, attach: true });

    test('Cancel is disabled and the overlay does not close it', () => {
      const r = render({ licence: { loading: true } });
      const modal = r.wrapper.find(Modal).first();

      expect(modal.prop('cancelButton').disabled).toBe(true);
      expect(modal.prop('allowCloseOutside')).toBe(false);
    });

    test('Esc is swallowed before the dialog sees it', () => {
      const r = renderSaving();
      const event = new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true });
      const seen = jest.fn();
      document.addEventListener('keydown', seen);

      act(() => {
        document.body.dispatchEvent(event);
      });
      r.wrapper.update();

      expect(seen).not.toHaveBeenCalled();
      expect(r.wrapper.find('[data-automation-id="licenceKeyField"]')).not.toHaveLength(0);
      document.removeEventListener('keydown', seen);
    });

    test('the header cross does nothing', () => {
      renderSaving();
      const cross = headerButton();
      const seen = jest.fn();
      document.addEventListener('click', seen);

      expect(cross).not.toBeNull();
      act(() => {
        cross.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });

      expect(seen).not.toHaveBeenCalled();
      document.removeEventListener('click', seen);
    });

    test('an onClose that still arrives does not hide the dialog', () => {
      const r = render({ licence: { loading: true } });
      act(() => {
        r.wrapper.find(Modal).first().prop('onClose')();
      });

      expect(r.dispatchSpy).not.toHaveBeenCalledWith({ type: 'hideModal' });
    });

    test('once the save has answered, Esc reaches the dialog again', () => {
      const r = renderSaving();
      r.setLicence({ loading: false, rejection: SERVER_MESSAGE });
      const seen = jest.fn();
      document.addEventListener('keydown', seen);

      act(() => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });

      expect(seen).toHaveBeenCalled();
      expect(r.wrapper.find(Modal).first().prop('cancelButton').disabled).toBe(false);
      document.removeEventListener('keydown', seen);
    });
  });

  describe('a key that cannot be right', () => {
    test('the error describes a mis-paste, and asks for nothing PEM-shaped', () => {
      const r = render();
      fill(r, { key: 'QUJDREVGR0hJSkt*' });
      r.blur('licenceKeyField');

      const message = r.field('licenceKeyField').prop('error');

      expect(message).toBe(
        "That doesn't look like a complete license key. Paste the whole value delivered with your purchase.",
      );
      expect(message).not.toMatch(/PEM|BEGIN|END/);
      // claims nothing about validity, which this screen cannot judge
      expect(message).not.toMatch(/invalid|expired|wrong/i);
    });
  });

  // One modal at one height: a failing field's helper line is replaced by the message.
  describe('a field showing a message does not also show its helper', () => {
    test('the customer ID replaces its helper', () => {
      const r = render();
      r.blur('customerIdField');

      expect(r.field('customerIdField').prop('error')).toBeTruthy();
      expect(r.field('customerIdField').prop('helpText')).toBeUndefined();
    });

    test('the key replaces its helper', () => {
      const r = render();
      fill(r, { key: 'not base64!' });
      r.blur('licenceKeyField');

      expect(r.field('licenceKeyField').prop('error')).toBeTruthy();
      expect(r.field('licenceKeyField').prop('helpText')).toBeUndefined();
    });

    test('an untouched field still explains itself', () => {
      const r = render();

      expect(r.field('customerIdField').prop('helpText')).toContain('Delivered together with');
      expect(r.field('licenceKeyField').prop('helpText')).toContain('Stored encrypted');
    });
  });

  describe('the server refuses the key', () => {
    const submitAndReject = () => {
      const r = render();
      fill(r);
      r.add();
      r.setLicence({ loading: true });
      r.setLicence({ loading: false, rejection: SERVER_MESSAGE });

      return r;
    };

    test('the dialog stays and shows the server message under the key field', () => {
      const r = submitAndReject();

      expect(r.wrapper.find(Modal)).toHaveLength(1);
      expect(r.field('licenceKeyField').prop('error')).toBe(SERVER_MESSAGE);
      expect(r.field('licenceKeyField').prop('helpText')).toBeUndefined();
    });

    test('the same key is not offered again until it is changed', () => {
      const r = submitAndReject();

      expect(r.okButton().disabled).toBe(true);

      r.type('licenceKeyField', `${GOOD_KEY.slice(0, -1)}A`);

      expect(r.field('licenceKeyField').prop('error')).toBeUndefined();
      expect(r.okButton().disabled).toBe(false);
    });

    test('a rejection left from an earlier dialog is not shown in a new one', () => {
      const r = render({ licence: { rejection: SERVER_MESSAGE } });
      fill(r);

      expect(r.field('licenceKeyField').prop('error')).toBeUndefined();
    });
  });
});
