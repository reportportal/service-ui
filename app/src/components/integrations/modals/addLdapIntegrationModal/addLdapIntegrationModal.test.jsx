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
import { act } from 'react';
import { Provider } from 'react-redux';
import { createStore, combineReducers } from 'redux';
import { reducer as formReducer, change } from 'redux-form';
import { IntlProvider } from 'react-intl';
import { INTEGRATION_FORM } from 'components/integrations/elements';
import AddLdapIntegrationModal from './addLdapIntegrationModal';

jest.mock('components/main/modal', () => ({
  withModal: () => (Component) => Component,
}));

jest.mock('@reportportal/ui-kit', () => ({
  __esModule: true,
  ...jest.requireActual('@reportportal/ui-kit'),
  // eslint-disable-next-line react/prop-types
  Modal: ({ createFooter, children }) => (
    <div>
      {children}
      {createFooter(() => {})}
    </div>
  ),
}));

// A one-field form in place of the LDAP fields: the manager password is required, like the
// "Enter the manager password again" check on a URL change.
jest.mock('./twoSteps/twoStepsContent', () => {
  const { reduxForm, Field } = jest.requireActual('redux-form');
  const { INTEGRATION_FORM: FORM } = jest.requireActual('components/integrations/elements');
  // a stable reference: redux-form re-registers a field whose validate changes
  const required = (value) => (value ? undefined : 'required');
  // eslint-disable-next-line react/prop-types
  const Content = ({ handleSubmit, onSubmit }) => (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Field
        name="managerPassword"
        component="input"
        validate={required}
      />
    </form>
  );
  return { TwoStepsContent: reduxForm({ form: FORM })(Content) };
});

describe('AddLdapIntegrationModal', () => {
  test('"Save & close" saves after a first attempt was stopped by validation', () => {
    const store = createStore(combineReducers({ form: formReducer }));
    const onConfirm = jest.fn();
    const wrapper = mount(
      <Provider store={store}>
        <IntlProvider locale="en" onError={() => {}}>
          <AddLdapIntegrationModal data={{ onConfirm, customProps: { isEdit: true } }} />
        </IntlProvider>
      </Provider>,
    );
    const clickSaveAndClose = () =>
      act(() => {
        wrapper.find('button[data-automation-id="saveAndCloseButton"]').simulate('click');
      });

    clickSaveAndClose();
    expect(onConfirm).not.toHaveBeenCalled();

    act(() => {
      store.dispatch(change(INTEGRATION_FORM, 'managerPassword', 'secret'));
    });
    wrapper.update();
    clickSaveAndClose();

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm.mock.calls[0][0]).toMatchObject({ managerPassword: 'secret' });
  });
});
