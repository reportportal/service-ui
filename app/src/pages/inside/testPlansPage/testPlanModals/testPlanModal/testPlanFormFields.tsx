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

import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { FieldText, FieldTextFlex } from '@reportportal/ui-kit';

import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import { FieldErrorHint, FieldProvider } from 'components/fields';
import { commonMessages } from 'pages/inside/common/common-messages';

import { TestPlanAttributes } from './testPlanAttributes';
import { messages } from './messages';
import {
  DESCRIPTION_FIELD,
  DESCRIPTION_FIELD_MAX_LENGTH,
  NAME_FIELD,
  NAME_FIELD_MAX_LENGTH,
} from '../constants';

interface TestPlanFormFieldsProps {
  /** Fields shown after the Description, before the attributes. */
  afterDescriptionFields?: ReactNode;
}

/**
 * Name, Description and Test plan attributes of a Test Plan form: the Create, Edit and Duplicate
 * Test Plan modals and "Create new test plan" in Add to Test Plan. Inside a redux-form FormSection
 * the fields are bound to that section.
 */
export const TestPlanFormFields = ({ afterDescriptionFields }: TestPlanFormFieldsProps = {}) => {
  const { formatMessage } = useIntl();

  return (
    <>
      <FieldProvider name={NAME_FIELD} placeholder={formatMessage(messages.enterTestPlanName)}>
        <FieldErrorHint provideHint={false}>
          <FieldText
            label={formatMessage(COMMON_LOCALE_KEYS.NAME)}
            defaultWidth={false}
            isRequired
            maxLength={NAME_FIELD_MAX_LENGTH}
          />
        </FieldErrorHint>
      </FieldProvider>
      <FieldProvider
        name={DESCRIPTION_FIELD}
        placeholder={formatMessage(messages.addTestPlanDescription)}
      >
        <FieldErrorHint provideHint={false}>
          <FieldTextFlex
            label={formatMessage(commonMessages.description)}
            value=""
            maxLength={DESCRIPTION_FIELD_MAX_LENGTH}
            maxLengthDisplay={DESCRIPTION_FIELD_MAX_LENGTH}
          />
        </FieldErrorHint>
      </FieldProvider>
      {afterDescriptionFields}
      <TestPlanAttributes />
    </>
  );
};
