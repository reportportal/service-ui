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

import { useCallback, useRef } from 'react';
import type { MutableRefObject, ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch } from 'react-redux';
import { untouch } from 'redux-form';
import { createClassnames } from 'common/utils';
import { AsyncAutocompleteV2 } from 'componentLibrary/autocompletes/asyncAutocompleteV2';
import { FieldErrorHint } from 'components/fields/fieldErrorHint';
import { FieldProvider } from 'components/fields/fieldProvider';
import { UserAvatar } from 'pages/inside/common/userAvatar';
import { URLS } from 'common/urls';
import { messages } from 'common/constants/localization/invitationsLocalization';
import { email as emailValidator } from 'common/utils/validation/validate';
import { MailIcon } from '@reportportal/ui-kit';
import { INSTANCE_FORM_NAME } from './utils';
import styles from './InviteUserEmailAutocompleteField.scss';

const cx = createClassnames(styles);

interface EmailOption {
  id: number | string;
  email: string;
  fullName: string;
  isCustom?: boolean;
  accountType?: string;
}

const USER_SEARCH_LIMIT = 20;
const EMAIL_FILTER_KEY = 'email';
const OPERATION_CNT = 'CNT';
const CUSTOM_INVITE_ID = '__custom_email__';

const isValidEmail = (value: string): boolean => {
  return emailValidator((value || '').trim()) === true;
};

const getRequestParams = (inputValue: string) => ({
  method: 'post' as const,
  data: {
    limit: USER_SEARCH_LIMIT,
    offset: 0,
    sort: 'full_name',
    order: 'ASC',
    search_criteria: [
      {
        filter_key: EMAIL_FILTER_KEY,
        operation: OPERATION_CNT,
        value: (inputValue || '').trim(),
      },
    ],
  },
});

interface InstanceUserSearchItem {
  id?: number;
  email?: string;
  full_name?: string;
  account_type?: string;
}

const makeBaseOptions = (response: { items?: InstanceUserSearchItem[] }): EmailOption[] => {
  const items = response?.items ?? [];
  return items
    .filter((item): item is InstanceUserSearchItem & { id: number; email: string } =>
      Boolean(item?.email && item?.id != null),
    )
    .map((item) => ({
      id: item.id,
      email: item.email,
      fullName: item.full_name ?? '',
      accountType: item.account_type,
    }));
};

function parseValueToString(value: string | EmailOption | null): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  return value.email ?? '';
}

function getUniqKey(item: string | EmailOption): string {
  if (typeof item === 'string') return item;
  return String(item.id);
}

type GetItemPropsT<T> = (args: { item: T; index: number }) => Record<string, unknown>;

function renderOption(
  item: EmailOption,
  index: number,
  isNew: boolean,
  getItemProps: GetItemPropsT<string | EmailOption>,
  formatMessage: (message: typeof messages.sendNewInviteViaEmail) => string,
): ReactNode {
  if (isNew) return null;
  const itemProps = getItemProps({ item, index });

  if (item.isCustom) {
    return (
      <li key={getUniqKey(item)} className={cx('option')} {...itemProps}>
        <div className={cx('avatar')}>
          <MailIcon />
        </div>
        <div className={cx('info')}>
          <span className={cx('name')}>
            {formatMessage(messages.sendNewInviteViaEmail)}
          </span>
          <span className={cx('email')}>{item.email}</span>
        </div>
      </li>
    );
  }

  return (
    <li key={getUniqKey(item)} className={cx('option')} {...itemProps}>
      <UserAvatar
        userId={item.id}
        userName={item.fullName || item.email}
        thumbnail
        className={cx('avatar')}
      />
      <div className={cx('info')}>
        <span className={cx('name')}>{item.fullName}</span>
        <span className={cx('email')}>{item.email}</span>
      </div>
    </li>
  );
}

const InviteUserEmailAutocompleteFieldContent = ({
  inputValueRef,
  input,
  onFocus,
  onResetTouched,
  onUserSelect,
  ...rest
}: {
  inputValueRef: MutableRefObject<string>;
  input?: {
    onChange: (value: unknown) => void;
    setTouched?: (touched: boolean) => void;
    onFocus?: () => void;
  };
  onFocus?: () => void;
  onResetTouched?: () => void;
  onUserSelect?: (userId: number | null, accountType?: string | null) => void;
  [key: string]: unknown;
}) => {
  const { formatMessage } = useIntl();

  const customGetRequestParams = useCallback((inputValue: string) => {
    inputValueRef.current = inputValue;
    return getRequestParams(inputValue);
  }, [inputValueRef]);

  const makeOptions = useCallback((response: { items?: InstanceUserSearchItem[] }): EmailOption[] => {
    const baseOptions = makeBaseOptions(response);
    const inputValue = inputValueRef.current;

    if (baseOptions.length === 0 && isValidEmail(inputValue)) {
      return [
        {
          id: CUSTOM_INVITE_ID,
          email: inputValue.trim(),
          fullName: '',
          isCustom: true,
        },
      ];
    }

    return baseOptions;
  }, [inputValueRef]);

  const handleFocus = useCallback(() => {
    onFocus?.();
    onResetTouched?.();
  }, [onFocus, onResetTouched]);

  const placeholder = formatMessage(messages.inputPlaceholderInstance);
  const customEmptyListMessage = formatMessage(messages.noMatchesContinueTyping);
  const label = formatMessage(messages.email);

  const handleRenderOption = useCallback(
    (item: EmailOption, index: number, isNew: boolean, getItemProps: GetItemPropsT<string | EmailOption>) =>
      renderOption(item, index, isNew, getItemProps, formatMessage),
    [formatMessage],
  );

  const { onChange: restOnChange, ...restWithoutOnChange } = rest as { onChange?: (value: unknown) => void; [key: string]: unknown };

  return (
    <AsyncAutocompleteV2
      placeholder={placeholder}
      getURI={URLS.searchAllUsers}
      getRequestParams={customGetRequestParams}
      makeOptions={makeOptions}
      parseValueToString={parseValueToString}
      getUniqKey={getUniqKey}
      renderOption={handleRenderOption}
      createWithoutConfirmation
      minLength={1}
      customEmptyListMessage={customEmptyListMessage}
      inputProps={{
        label,
        autoComplete: 'one-time-code',
        clearable: true,
        onClear: () => {
          inputValueRef.current = '';
          input?.onChange(null);
          onUserSelect?.(null);
        },
        onFocus: handleFocus,
      }}
      isRequired
      useFixedPositioning={false}
      {...restWithoutOnChange}
      onChange={(selected: EmailOption | null) => {
        restOnChange?.(selected);
        if (selected && typeof selected.id === 'number' && !selected.isCustom) {
          onUserSelect?.(selected.id, selected.accountType ?? null);
        } else {
          onUserSelect?.(null);
        }
      }}
    />
  );
};

interface InviteUserEmailAutocompleteFieldProps {
  onUserSelect?: (userId: number | null, accountType?: string | null) => void;
}

export const InviteUserEmailAutocompleteField = ({ onUserSelect }: InviteUserEmailAutocompleteFieldProps) => {
  const inputValueRef = useRef('');
  const dispatch = useDispatch();

  const handleResetTouched = useCallback(() => {
    dispatch(untouch(INSTANCE_FORM_NAME, 'email'));
  }, [dispatch]);

  return (
    <FieldProvider name="email">
      <FieldErrorHint provideHint={false}>
        <InviteUserEmailAutocompleteFieldContent
          inputValueRef={inputValueRef}
          onResetTouched={handleResetTouched}
          onUserSelect={onUserSelect}
        />
      </FieldErrorHint>
    </FieldProvider>
  );
};
