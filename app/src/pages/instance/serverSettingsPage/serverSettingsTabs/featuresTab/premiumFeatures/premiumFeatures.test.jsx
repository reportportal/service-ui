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
import { DeleteConfirmationModal } from 'components/deleteConfirmationModal';
import { PremiumFeatures } from './premiumFeatures';
import { AddLicenceModal } from './addLicenceModal';

const render = (props = {}) => {
  const wrapper = mount(
    <IntlProvider locale="en" onError={() => {}}>
      <PremiumFeatures isAdmin {...props} />
    </IntlProvider>,
  );
  const find = (id) => wrapper.find(`[data-automation-id="${id}"]`);

  return { wrapper, find };
};

describe('PremiumFeatures', () => {
  describe('while the licence is being read', () => {
    test('a loader stands in for the row, and neither state is guessed', () => {
      const { find } = render({ fetching: true, configured: true, customerId: 'acme-corp' });

      expect(find('licenceLoader')).not.toHaveLength(0);
      expect(find('licenceCard')).toHaveLength(0);
      expect(find('licenceEmptyState')).toHaveLength(0);
    });
  });

  describe('with no licence stored', () => {
    test('no field is on screen until the admin acts', () => {
      const { find } = render();

      expect(find('licenceEmptyState')).not.toHaveLength(0);
      expect(find('customerIdField')).toHaveLength(0);
      expect(find('licenceKeyField')).toHaveLength(0);
    });

    test('it says what a licence is for, and offers one action', () => {
      const { find } = render();

      expect(find('licenceEmptyState').first().text()).toContain(
        'Premium plugins need a license to install',
      );
      expect(find('addLicence').first().text()).toBe('Add License');
    });

    test('renewal is not offered before there is a licence', () => {
      expect(render().find('requestLicenceRenewal')).toHaveLength(0);
    });

    test('the action opens the dialog rather than revealing a form', () => {
      const showModal = jest.fn();
      render({ showModal }).find('addLicence').first().prop('onClick')();

      expect(showModal).toHaveBeenCalledTimes(1);
      expect(showModal.mock.calls[0][0].component.type).toBe(AddLicenceModal);
    });
  });

  describe('with a licence stored', () => {
    const stored = { configured: true, customerId: 'acme-corp' };

    test('the row shows the customer ID and a masked key, and nothing else', () => {
      const { find } = render(stored);

      expect(find('licenceCustomerId').first().text()).toBe('acme-corp');
      expect(find('licenceCard').first().text()).not.toMatch(/tier|expir|issued/i);
    });

    test('there is no way to edit it, only to delete it', () => {
      const { wrapper, find } = render(stored);
      const labels = wrapper.find('button').map((node) => node.text().toLowerCase());

      expect(labels.some((label) => label.includes('edit'))).toBe(false);
      expect(find('removeLicence')).not.toHaveLength(0);
    });

    describe('Delete License', () => {
      const openDialog = (props = {}) => {
        const showModal = jest.fn();
        render({ ...stored, ...props, showModal })
          .find('removeLicence')
          .first()
          .prop('onClick')();

        return showModal.mock.calls[0][0].component;
      };

      test('is the new confirmation dialog', () => {
        expect(openDialog().type).toBe(DeleteConfirmationModal);
      });

      test('says what is removed, what keeps running and what stays blocked', () => {
        expect(openDialog().props.description).toBe(
          'The customer ID and license key will be removed from this instance. Already installed' +
            ' premium plugins will keep running. Install and upgrade stay blocked until you add a' +
            ' license again.',
        );
        expect(openDialog().props.title).toBe('Delete License');
      });

      test('nothing is removed until the dialog is confirmed', () => {
        const onRemove = jest.fn();
        const dialog = openDialog({ onRemove });

        expect(onRemove).not.toHaveBeenCalled();

        dialog.props.onConfirm();

        expect(onRemove).toHaveBeenCalled();
      });
    });

    describe('Request License Renewal', () => {
      test('is a text link to support with the renewal subject', () => {
        const link = render(stored).find('requestLicenceRenewal').first();

        expect(link.name()).toBe('a');
        expect(link.prop('href')).toBe(
          'mailto:support@reportportal.io?subject=Request%20License%20Renewal',
        );
        expect(link.text()).toContain('Request License Renewal');
      });
    });

    // L3: the save is confirmed by one toast, raised by the save itself
    test('nothing is reported inline under the row', () => {
      const { find } = render(stored);

      expect(find('licenceSaved')).toHaveLength(0);
      expect(find('licenceError')).toHaveLength(0);
    });
  });

  test('a non-admin sees no section at all', () => {
    const { wrapper } = render({ isAdmin: false, configured: true });

    expect(wrapper.find('[data-automation-id="premiumFeatures"]')).toHaveLength(0);
  });
});
