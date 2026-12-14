import { useIntl } from 'react-intl';
import {
  CONDITION_HAS,
  CONDITION_IN,
  CONDITION_SWT,
  ENTITY_ATTRIBUTE,
  ENTITY_NAME,
  ENTITY_STATUS,
} from 'components/filterEntities/constants';
import { commonValidators } from 'common/utils/validation';
import { FAILED, IN_PROGRESS, INTERRUPTED, PASSED, SKIPPED } from 'common/constants/testStatuses';
import { statusLocalization } from 'common/constants/localization/statusLocalization';
import { messages } from '../messages';

export const useEntityConfig = (entityType, filterValues) => {
  const { formatMessage } = useIntl();

  const entityConfig = {
    [ENTITY_NAME]: {
      id: ENTITY_NAME,
      value: filterValues[ENTITY_NAME] || {
        condition: CONDITION_SWT,
      },
      validationFunc: commonValidators.itemNameEntity,
      title: formatMessage(messages.testNameTitle),
      active: true,
      removable: false,
      static: true,
      customProps: {
        conditionLabel: formatMessage(messages.startsWithOperator),
        placeholder: formatMessage(messages.testNamePlaceholder),
        maxLength: 128,
      },
    },
    [ENTITY_ATTRIBUTE]: {
      id: ENTITY_ATTRIBUTE,
      value: filterValues[ENTITY_ATTRIBUTE] || {
        condition: CONDITION_HAS,
      },
      validationFunc: commonValidators.requiredField,
      title: formatMessage(messages.Attribute),
      active: true,
      removable: false,
      customProps: {
        isAttributeValueRequired: true,
        isAttributeKeyRequired: false,
      },
    },
    [ENTITY_STATUS]: {
      id: ENTITY_STATUS,
      value: filterValues[ENTITY_STATUS] || {
        condition: CONDITION_IN,
      },
      title: formatMessage(messages.statusTitle),
      active: true,
      removable: false,
      customProps: {
        options: [
          {
            label: formatMessage(statusLocalization[PASSED]),
            value: PASSED.toUpperCase(),
          },
          {
            label: formatMessage(statusLocalization[FAILED]),
            value: FAILED.toUpperCase(),
          },
          {
            label: formatMessage(statusLocalization[SKIPPED]),
            value: SKIPPED.toUpperCase(),
          },
          {
            label: formatMessage(statusLocalization[INTERRUPTED]),
            value: INTERRUPTED.toUpperCase(),
          },
          {
            label: formatMessage(statusLocalization[IN_PROGRESS]),
            value: IN_PROGRESS.toUpperCase(),
          },
        ],
        placeholder: formatMessage(messages.statusPlaceholder),
      },
    },
  };
  return entityConfig[entityType];
};

export const createEntityFilterComponentByType = (entityType) => {
  return function TestCaseEntityComponent({ filterValues, render, disabled, ...rest }) {
    const entity = useEntityConfig(entityType, filterValues);

    return render({
      filterEntities: [entity],
      disabled,
      ...rest,
    });
  };
};

export const TestCaseSearchNameEntity = createEntityFilterComponentByType(ENTITY_NAME);
export const TestCaseSearchAttributeEntity = createEntityFilterComponentByType(ENTITY_ATTRIBUTE);
export const TestCaseSearchStatusEntity = createEntityFilterComponentByType(ENTITY_STATUS);
