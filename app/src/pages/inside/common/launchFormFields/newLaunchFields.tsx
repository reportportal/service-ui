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

import { useIntl } from 'react-intl';
import { useCallback } from 'react';
import { Field } from 'redux-form';
import { FieldText, FieldTextFlex } from '@reportportal/ui-kit';
import { useSelector } from 'react-redux';
import { isString } from 'es-toolkit';

import { createClassnames } from 'common/utils';
import { URLS } from 'common/urls';
import { projectKeySelector } from 'controllers/project';
import { FieldProvider, FieldErrorHint } from 'components/fields';
import { FieldElement } from 'pages/inside/projectSettingsPageContainer/content/elements';
import { commonMessages } from 'pages/inside/common/common-messages';
import { MAX_FIELD_LENGTH } from 'common/utils/validation';

import { NewLaunchFieldsProps } from './types';
import { LAUNCH_FORM_FIELD_NAMES, LAUNCH_NAME_MAX_LENGTH } from './constants';
import { messages } from './messages';
import { AttributeListField } from './attributeListField';
import { TestPlanLinkBlock } from './testPlanLink';

import styles from './launchFormFields.scss';

const cx = createClassnames(styles);

export const NewLaunchFields = ({
  hideTestPlanField = false,
  descriptionPlaceholder,
  descriptionRef,
  testPlanNotice,
  initialTestPlanLink,
  autocompleteProps,
}: NewLaunchFieldsProps) => {
  const { formatMessage } = useIntl();

  const validateLaunchName = useCallback(
    (value: string): string | undefined => {
      const stringValue = isString(value) ? value : '';
      if (!stringValue.trim()) {
        return formatMessage(messages.launchNameRequired);
      }
      return undefined;
    },
    [formatMessage],
  );

  const projectKey = useSelector(projectKeySelector);
  const resolvedAutocompleteProps = {
    useFixedPositioning: true,
    keyMenuClassName: cx('modal-autocomplete-menu'),
    valueMenuClassName: cx('modal-autocomplete-menu'),
    ...autocompleteProps,
  };

  const getURIKey = useCallback(
    (search = '') => URLS.launchAttributeKeysSearch(projectKey)(search),
    [projectKey],
  );

  const getURIValue = useCallback(
    (key?: string) =>
      (search = '') =>
        URLS.launchAttributeValuesSearch(projectKey, key)(search),
    [projectKey],
  );

  return (
    <>
      <div className={cx('launch-name-field')}>
        <FieldProvider
          name={LAUNCH_FORM_FIELD_NAMES.NAME}
          placeholder={formatMessage(messages.enterLaunchName)}
          validate={validateLaunchName}
        >
          <FieldErrorHint provideHint={false}>
            <FieldText
              label={formatMessage(messages.launchName)}
              defaultWidth={false}
              isRequired
              maxLength={LAUNCH_NAME_MAX_LENGTH}
            />
          </FieldErrorHint>
        </FieldProvider>
      </div>

      <div className={cx('description-field')}>
        <FieldProvider
          name={LAUNCH_FORM_FIELD_NAMES.DESCRIPTION}
          placeholder={
            descriptionPlaceholder || formatMessage(messages.addLaunchDescriptionOptional)
          }
        >
          <FieldErrorHint provideHint={false}>
            <FieldTextFlex
              ref={descriptionRef}
              label={formatMessage(commonMessages.description)}
              maxLength={MAX_FIELD_LENGTH}
              maxLengthDisplay={MAX_FIELD_LENGTH}
              minHeight={120}
              value=""
            />
          </FieldErrorHint>
        </FieldProvider>
      </div>

      <div className={cx('attributes-section')}>
        <FieldElement
          label={formatMessage(commonMessages.launchAttributes)}
          withoutProvider
          childrenClassName={cx('attributes-content')}
        >
          <Field
            name={LAUNCH_FORM_FIELD_NAMES.ATTRIBUTES}
            component={AttributeListField}
            showButton
            newAttrMessage={formatMessage(messages.addAttributes)}
            addButtonClassName={cx('add-attribute-button')}
            maxLength={50}
            editable
            defaultOpen={false}
            getURIKey={getURIKey}
            getURIValue={getURIValue}
            autocompleteProps={resolvedAutocompleteProps}
            isAttributeKeyRequired
            isAttributeValueRequired
          />
        </FieldElement>
      </div>

      {!hideTestPlanField && (
        <TestPlanLinkBlock notice={testPlanNotice} initialLink={initialTestPlanLink} />
      )}
    </>
  );
};
