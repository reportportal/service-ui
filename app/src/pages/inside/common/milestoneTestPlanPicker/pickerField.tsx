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

import { ComponentProps, ReactNode, useId, useRef } from 'react';
import { noop } from 'es-toolkit';
import { FieldLabel, SingleAutocomplete, Tooltip } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';
import { MODAL_POPUP_Z_INDEX } from 'common/constants/zIndex';
import { AsyncAutocompleteV2 } from 'componentLibrary/autocompletes/asyncAutocompleteV2';
import { keepTestPlanOnBlur } from 'pages/inside/common/launchFormFields/testPlanFieldState';

import { getOptionKey, getOptionName } from './utils';

import styles from './milestoneTestPlanPicker.scss';

const cx = createClassnames(styles);

interface PickerOption {
  id: number;
  name: string;
}

export interface PickerFieldProps<T extends PickerOption> {
  label: string;
  placeholder: string;
  value: T | null;
  onChange: (value: T | null) => void;
  getURI: (search: string) => string;
  renderOption?: ComponentProps<typeof SingleAutocomplete<T>>['renderOption'];
  disabled?: boolean;
  /** Shown on hover while the field is disabled. */
  disabledTooltip?: string;
  /** Shown under the field. */
  notice?: ReactNode;
  /** Shown in the open list when it has no options. */
  emptyListMessage?: string;
  /** Validation error shown under the field. */
  error?: string;
  onBlur?: () => void;
}

const makeOptions = <T,>(response: { content: T[] }) => response.content;

/**
 * A required single-choice field of the Milestone -> Test Plan picker. It has no clear (x) icon,
 * and a search typed and left without choosing an option keeps the selected value.
 */
export const PickerField = <T extends PickerOption>({
  label,
  placeholder,
  value,
  onChange,
  getURI,
  renderOption,
  disabled = false,
  disabledTooltip,
  notice,
  emptyListMessage,
  error,
  onBlur,
}: PickerFieldProps<T>) => {
  const labelId = useId();
  const isLeavingFieldRef = useRef(false);
  // the menu and the tooltip are drawn above the modal, so the modal does not clip them
  const menuPortalRoot = document.getElementById('tooltip-root') || document.body;

  const handleBlur = () => {
    isLeavingFieldRef.current = true;
    setTimeout(() => {
      isLeavingFieldRef.current = false;
    });
    onBlur?.();
  };

  const stateReducer = <S, C extends { selectedItem?: S | null; inputValue?: string }>(
    state: { selectedItem: S | null; inputValue: string | null },
    changes: C,
  ) =>
    keepTestPlanOnBlur(
      state,
      changes,
      isLeavingFieldRef.current,
      getOptionName as (item: S) => string,
    );

  const autocomplete = (
    <AsyncAutocompleteV2
      value={value}
      placeholder={placeholder}
      getURI={getURI}
      makeOptions={makeOptions}
      minLength={0}
      onChange={(option: T | null) => onChange(option ?? null)}
      onFocus={noop}
      onBlur={handleBlur}
      stateReducer={stateReducer}
      parseValueToString={getOptionName}
      getUniqKey={getOptionKey}
      renderOption={renderOption}
      disabled={disabled}
      isRequired
      isDropdownMode
      createWithoutConfirmation
      skipOptionCreation
      useFixedPositioning
      dropdownMatchInputWidth
      menuPortalRoot={menuPortalRoot}
      menuClassName={cx('picker-field__menu')}
      customEmptyListMessage={emptyListMessage}
      // the label is a sibling of the input, and the asterisk alone is not announced
      inputProps={{ 'aria-labelledby': labelId, 'aria-required': true }}
      error={error}
      touched={!!error}
    />
  );

  // The ui-kit disables only the input: the fieldset also disables the dropdown button, which
  // keyboard users could otherwise open.
  const field = (
    <fieldset className={cx('picker-field__fieldset')} disabled={disabled}>
      {autocomplete}
    </fieldset>
  );

  return (
    <div className={cx('picker-field')}>
      <FieldLabel id={labelId} isRequired>
        {label}
      </FieldLabel>
      {disabled && disabledTooltip ? (
        <Tooltip
          content={disabledTooltip}
          placement="top"
          wrapperClassName={cx('picker-field__tooltip')}
          zIndex={MODAL_POPUP_Z_INDEX}
          portalRoot={menuPortalRoot}
        >
          {field}
        </Tooltip>
      ) : (
        field
      )}
      {notice && <div className={cx('picker-field__notice')}>{notice}</div>}
    </div>
  );
};
