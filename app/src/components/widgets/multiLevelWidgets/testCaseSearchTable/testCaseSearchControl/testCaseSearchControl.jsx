/*
 * Copyright 2025 EPAM Systems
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

import { useState } from 'react';
import { FilterEntitiesContainer } from 'components/filterEntities/containers';
import classNames from 'classnames/bind';
import PropTypes from 'prop-types';
import { useIntl } from 'react-intl';
import { ENTITY_NAME, ENTITY_ATTRIBUTE, ENTITY_STATUS } from 'components/filterEntities/constants';
import { COMMON_LOCALE_KEYS } from 'common/constants/localization';
import {
  TestCaseSearchAttributeEntity,
  TestCaseSearchStatusEntity,
  useEntityConfig,
} from './entityProvider';
import {
  TestCaseSearchAttributeField,
  TestCaseSearchNameField,
  TestCaseSearchStatusField,
} from './testCaseSearchFields';
import styles from './testCaseSearchControl.scss';
import { messages } from '../messages';

const cx = classNames.bind(styles);

export const TestCaseSearchControl = ({ filter = {}, onSearchChange, onClear, onStatusChange }) => {
  const isFilterEmpty = !filter || (!filter.name && !filter.compositeAttribute);
  const isSearchByAttribute = !isFilterEmpty && !!filter.compositeAttribute;
  const isSearchByName = !isFilterEmpty && !!filter.name;
  const { formatMessage } = useIntl();
  const nameEntity = useEntityConfig(ENTITY_NAME, filter);
  const searchedName = filter[ENTITY_NAME]?.value;

  const [nameDraft, setNameDraft] = useState(searchedName || '');
  // the status chosen before the name became too short; it is restored once the name is valid again
  const [heldStatus, setHeldStatus] = useState(null);
  const nameError = nameDraft ? nameEntity.validationFunc({ value: nameDraft }) : undefined;

  const handleNameChange = ({ value, condition }) => {
    setNameDraft(value);

    if (value && !nameEntity.validationFunc({ value })) {
      setHeldStatus(null);
      onSearchChange({
        ...filter,
        ...(heldStatus && { [ENTITY_STATUS]: heldStatus }),
        [ENTITY_NAME]: { value, condition },
      });
      return;
    }

    if (!value) {
      setHeldStatus(null);
    } else if (searchedName) {
      setHeldStatus(filter[ENTITY_STATUS] || null);
    }

    if (searchedName) {
      onClear();
    }
  };

  const handleEntitiesChange = (entity) => {
    if (entity?.[ENTITY_NAME]?.value || entity?.[ENTITY_ATTRIBUTE]?.value) {
      onSearchChange(entity);
    } else if (entity?.[ENTITY_NAME]?.value === '' || entity?.[ENTITY_ATTRIBUTE]?.value === '') {
      onClear();
    }
  };

  const handleAttributeChange = (entity) => {
    setNameDraft('');
    setHeldStatus(null);
    handleEntitiesChange(entity);
  };

  const renderFilterField = ({
    entityProvider,
    FieldComponent,
    entities = filter,
    isDisabled = false,
    onEntitiesChange = handleEntitiesChange,
    tooltipText = '',
  }) => (
    <FilterEntitiesContainer
      onChange={onEntitiesChange}
      entities={entities}
      entitiesProvider={entityProvider}
      render={({ filterEntities: [entity], filterErrors, onFilterValidate, onFilterChange }) => (
        <FieldComponent
          entity={entity}
          error={filterErrors[entity.id]}
          disabled={isDisabled}
          disabledTooltip={tooltipText}
          onChange={(value) => {
            if (entity.validationFunc) {
              onFilterValidate(entity.id, entity.validationFunc({ ...entity, value: value.value }));
            }
            onFilterChange(entity.id, value);
          }}
        />
      )}
    />
  );

  return (
    <div className={cx('filter-controls')}>
      <TestCaseSearchNameField
        entity={{ ...nameEntity, value: { ...nameEntity.value, value: nameDraft } }}
        error={nameError}
        disabled={isSearchByAttribute}
        disabledTooltip={formatMessage(messages.oneOption)}
        onChange={handleNameChange}
      />
      <span className={cx('separator')}>{formatMessage(COMMON_LOCALE_KEYS.OR)}</span>
      {renderFilterField({
        entityProvider: TestCaseSearchAttributeEntity,
        FieldComponent: TestCaseSearchAttributeField,
        isDisabled: isSearchByName,
        onEntitiesChange: handleAttributeChange,
        tooltipText: formatMessage(messages.oneOption),
      })}
      <span className={cx('separator')}>{formatMessage(COMMON_LOCALE_KEYS.AND)}</span>
      {renderFilterField({
        entityProvider: TestCaseSearchStatusEntity,
        FieldComponent: TestCaseSearchStatusField,
        entities: heldStatus ? { [ENTITY_STATUS]: heldStatus } : filter,
        isDisabled: isFilterEmpty,
        onEntitiesChange: onStatusChange,
        tooltipText: formatMessage(messages.testNameOrAttributeRequired),
      })}
    </div>
  );
};

TestCaseSearchControl.propTypes = {
  filter: PropTypes.object,
  onSearchChange: PropTypes.func,
  onClear: PropTypes.func,
  onStatusChange: PropTypes.func,
};
