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

import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames/bind';
import { defineMessages, useIntl } from 'react-intl';
import { useSelector } from 'react-redux';
import { Dropdown, FieldText } from '@reportportal/ui-kit';
import { URLS } from 'common/urls';
import { formatAttribute, parseQueryAttributes } from 'common/utils/attributeUtils';
import { projectKeySelector } from 'controllers/project';
import { ConditionalTooltip } from 'components/main/conditionalTooltip';
import { AttributeEditor } from 'componentLibrary/attributeEditor';
import { Attribute } from 'componentLibrary/attributeList/editableAttribute/attribute';
import styles from './testCaseSearchFields.scss';

const cx = classNames.bind(styles);

const messages = defineMessages({
  itemNameEntityHint: {
    id: 'LaunchLevelEntities.itemNameEntityHint',
    defaultMessage: 'At least 3 symbols required',
  },
  all: {
    id: 'Conditions.all',
    defaultMessage: 'All',
  },
  key: {
    id: 'AttributeEditor.keyLabel',
    defaultMessage: 'Key',
  },
  value: {
    id: 'AttributeEditor.valueLabel',
    defaultMessage: 'Value',
  },
});

const ERROR_MESSAGES = {
  itemNameEntityHint: messages.itemNameEntityHint,
};

const getMenuPortalRoot = () => document.getElementById('tooltip-root') || document.body;

const FieldTooltip = ({ content, children }) => (
  <ConditionalTooltip content={content} placement="top" wrapperClassName={cx('tooltip-wrapper')}>
    {children}
  </ConditionalTooltip>
);

FieldTooltip.propTypes = {
  content: PropTypes.string,
  children: PropTypes.node.isRequired,
};

export const TestCaseSearchNameField = ({ entity, error, disabled, disabledTooltip, onChange }) => {
  const { formatMessage } = useIntl();
  const {
    title,
    value: { value = '', condition },
    customProps: { conditionLabel, placeholder, maxLength },
  } = entity;
  const formattedError = error && ERROR_MESSAGES[error] ? formatMessage(ERROR_MESSAGES[error]) : error;

  return (
    <div className={cx('field', 'name-field')}>
      <span className={cx('label')}>
        {title} <span className={cx('label-condition')}>{conditionLabel}</span>
      </span>
      <FieldTooltip content={disabled ? disabledTooltip : null}>
        <FieldText
          value={value}
          placeholder={placeholder}
          aria-label={title}
          maxLength={maxLength}
          disabled={disabled}
          error={formattedError}
          touched={Boolean(formattedError)}
          defaultWidth={false}
          clearable
          onClear={() => onChange({ value: '', condition })}
          onChange={(event) => onChange({ value: event.target.value, condition })}
        />
      </FieldTooltip>
    </div>
  );
};

TestCaseSearchNameField.propTypes = {
  entity: PropTypes.object.isRequired,
  error: PropTypes.string,
  disabled: PropTypes.bool,
  disabledTooltip: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

const hasDraftValue = (container) =>
  Array.from(container.querySelectorAll('input')).some((input) => input.value);

export const TestCaseSearchAttributeField = ({ entity, disabled, disabledTooltip, onChange }) => {
  const { formatMessage } = useIntl();
  const projectKey = useSelector(projectKeySelector);
  const [hasDraft, setHasDraft] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const editorContainerRef = useRef(null);
  const syncDraftTimeoutRef = useRef(null);
  const {
    title,
    value: { value, condition },
    customProps: { isAttributeKeyRequired, isAttributeValueRequired },
  } = entity;
  const attributes = parseQueryAttributes({ value });

  useEffect(() => () => clearTimeout(syncDraftTimeoutRef.current), []);

  const syncDraft = () => {
    if (editorContainerRef.current) {
      setHasDraft(hasDraftValue(editorContainerRef.current));
    }
  };

  const resetEditor = () => {
    setHasDraft(false);
    setEditorKey((key) => key + 1);
  };

  const handleConfirm = (attribute) => {
    if (disabled) {
      return;
    }

    setHasDraft(false);
    onChange({ value: formatAttribute(attribute), condition });
  };

  const handleRemove = (index) => {
    const remaining = attributes.filter((_, attributeIndex) => attributeIndex !== index);

    resetEditor();
    onChange({ value: remaining.map(formatAttribute).join(','), condition });
  };

  return (
    <div className={cx('field', 'attribute-field')}>
      <span className={cx('label')}>{title}</span>
      <FieldTooltip content={disabled ? disabledTooltip : null}>
        {attributes.length ? (
          <div className={cx('attribute-box')}>
            {attributes.map((attribute, index) => (
              <Attribute
                key={formatAttribute(attribute)}
                attribute={attribute}
                disabled={disabled}
                onRemove={() => handleRemove(index)}
              />
            ))}
          </div>
        ) : (
          <div
            ref={editorContainerRef}
            className={cx('attribute-editor', { disabled })}
            onInput={syncDraft}
            onBlur={() => {
              syncDraftTimeoutRef.current = setTimeout(syncDraft);
            }}
          >
            <AttributeEditor
              key={editorKey}
              getURIKey={URLS.testItemAttributeKeysSearch(projectKey)}
              getURIValue={(key) => URLS.testItemAttributeValuesSearch(projectKey, '', key)}
              keyPlaceholder={formatMessage(messages.key)}
              valuePlaceholder={formatMessage(messages.value)}
              isAttributeKeyRequired={isAttributeKeyRequired}
              isAttributeValueRequired={isAttributeValueRequired}
              autocompleteProps={{ disabled, keepPlaceholderWhenDisabled: true }}
              hideActionButtons={!hasDraft || disabled}
              focusOnMount={false}
              onConfirm={handleConfirm}
              onCancel={resetEditor}
            />
          </div>
        )}
      </FieldTooltip>
    </div>
  );
};

TestCaseSearchAttributeField.propTypes = {
  entity: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  disabledTooltip: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

export const TestCaseSearchStatusField = ({ entity, disabled, disabledTooltip, onChange }) => {
  const { formatMessage } = useIntl();
  const {
    title,
    value: { value, condition },
    customProps: { options, placeholder },
  } = entity;
  const selectedValues = value ? value.split(',') : [];
  const isAllSelected = selectedValues.length === options.length;

  // the DS dropdown collapses a full selection into "All"; the widget lists every status instead
  const formatDisplayedValue = (displayedValue) =>
    isAllSelected ? options.map(({ label }) => label).join(', ') : displayedValue;

  return (
    <div className={cx('field', 'status-field')}>
      <span className={cx('label')}>{title}</span>
      <FieldTooltip content={disabled ? disabledTooltip : null}>
        <Dropdown
          options={options}
          value={selectedValues}
          placeholder={placeholder}
          disabled={disabled}
          multiSelect
          isOptionAllVisible
          optionAll={{ value: 'all', label: formatMessage(messages.all) }}
          formatDisplayedValue={formatDisplayedValue}
          menuPortalRoot={getMenuPortalRoot()}
          onChange={(nextValue) => onChange({ value: nextValue.join(','), condition })}
        />
      </FieldTooltip>
    </div>
  );
};

TestCaseSearchStatusField.propTypes = {
  entity: PropTypes.object.isRequired,
  disabled: PropTypes.bool,
  disabledTooltip: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};
