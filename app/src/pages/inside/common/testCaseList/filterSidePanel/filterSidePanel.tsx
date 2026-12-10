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

import { memo, useRef, useMemo, useState, useEffect, type ChangeEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useIntl } from 'react-intl';
import isEqual from 'fast-deep-equal';
import { Button, SidePanel, Dropdown, FieldText, CloseIcon, PlusIcon } from '@reportportal/ui-kit';
import type {
  DropdownOptionProps,
  DropdownValue,
  RenderDropdownOption,
} from '@reportportal/ui-kit/dropdown';
import { isEmpty } from 'es-toolkit/compat';

import { createClassnames } from 'common/utils';
import { MANUAL_LAUNCH_FILTER_EXECUTION_STATUSES } from 'controllers/manualLaunch';
import { ExecutionStatus } from 'types/testCase';
import { commonMessages } from 'pages/inside/common/common-messages';
import { PriorityIcon } from 'pages/inside/common/priorityIcon';
import type { TestCasePriority } from 'types/testCase';
import { messages as priorityMessages } from 'pages/inside/testCaseLibraryPage/createTestCaseModal/basicInformation/messages';

import { STATUS_TYPES } from '../constants';
import { messages } from './messages';
import { ensureArray, normalizeRequirements, normalizeSelection } from './utils';
import { useTagOptions } from './useTagOptions';
import {
  SearchConditions,
  normalizeSearchConditions,
  type SearchCondition,
} from './searchConditions';
import type { FilterApplyPayload } from './types';

import styles from './filterSidePanel.scss';

const cx = createClassnames(styles);

type DropdownSelection = string | string[] | null;

const EMPTY_STATUSES: string[] = [];

export const STATUS_OPTION_MESSAGES = {
  [ExecutionStatus.TO_RUN]: commonMessages.toRun,
  [ExecutionStatus.IN_PROGRESS]: commonMessages.inProgress,
  [ExecutionStatus.PASSED]: commonMessages.passed,
  [ExecutionStatus.FAILED]: commonMessages.failed,
  [ExecutionStatus.SKIPPED]: commonMessages.skipped,
};

const STATUSES_WITH_DOT = new Set<string>([
  ExecutionStatus.PASSED,
  ExecutionStatus.FAILED,
  ExecutionStatus.SKIPPED,
]);

/** An execution status with the dot of the Status filter (To run and In progress have none). */
export const StatusOptionLabel = ({ status, label }: { status: string; label: ReactNode }) => (
  <span className={cx('status-option')}>
    <span
      className={cx('status-option-dot', {
        [`status-option-dot--${status.toLowerCase()}`]: STATUSES_WITH_DOT.has(status),
      })}
      aria-hidden
    />
    {label}
  </span>
);

const renderStatusOption = ({ option }: DropdownOptionProps) => (
  <StatusOptionLabel status={String(option.value)} label={option.label} />
);

const EMPTY_REQUIREMENTS: string[] = [];

/** The Requirements block always shows at least one field. */
const toRequirementFields = (values: string[]) => (values.length ? values : ['']);

const EMPTY_SEARCH_CONDITIONS: SearchCondition[] = [];

const PRIORITY_VALUES: readonly DropdownValue[] = Object.values(STATUS_TYPES);

const isTestCasePriority = (value: DropdownValue): value is TestCasePriority =>
  PRIORITY_VALUES.includes(value);

export const renderPriorityOption: RenderDropdownOption = ({ option }) => (
  <div className={cx('priority-option')}>
    {isTestCasePriority(option.value) && <PriorityIcon priority={option.value} />}
    <span className={cx('priority-option__label')}>{option.label}</span>
  </div>
);

interface FilterSidePanelProps {
  isVisible: boolean;
  onClose: () => void;
  selectedPriorities: string[];
  selectedTags: string[];
  selectedRequirements?: string[];
  selectedStatuses?: string[];
  showStatusFilter?: boolean;
  showRequirements?: boolean;
  selectedSearchConditions?: SearchCondition[];
  showSearchConditions?: boolean;
  onPrioritiesChange: (priorities: string[]) => void;
  onTagsChange: (tags: string[]) => void;
  onApply: (payload: FilterApplyPayload) => void;
}

const FilterSidePanelComponent = ({
  isVisible,
  onClose,
  selectedPriorities,
  selectedTags,
  selectedRequirements = EMPTY_REQUIREMENTS,
  selectedStatuses = EMPTY_STATUSES,
  showStatusFilter = false,
  showRequirements = false,
  selectedSearchConditions = EMPTY_SEARCH_CONDITIONS,
  showSearchConditions = false,
  onPrioritiesChange,
  onTagsChange,
  onApply,
}: FilterSidePanelProps) => {
  const { formatMessage } = useIntl();
  const wasVisibleRef = useRef(false);
  const { tagOptions, fetchTagOptions } = useTagOptions();

  const [localSelectedPriorities, setLocalSelectedPriorities] =
    useState<string[]>(selectedPriorities);
  const [localSelectedTags, setLocalSelectedTags] = useState<string[]>(selectedTags);
  const [localSelectedStatuses, setLocalSelectedStatuses] = useState<string[]>(selectedStatuses);
  const [localRequirements, setLocalRequirements] = useState<string[]>(() =>
    toRequirementFields(selectedRequirements),
  );
  const requirementInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const focusRequirementIndexRef = useRef<number | null>(null);
  const [localSearchConditions, setLocalSearchConditions] =
    useState<SearchCondition[]>(selectedSearchConditions);

  useEffect(() => {
    if (isVisible && !wasVisibleRef.current) {
      setLocalSelectedPriorities(selectedPriorities);
      setLocalSelectedTags(selectedTags);
      setLocalSelectedStatuses(selectedStatuses);
      setLocalRequirements(toRequirementFields(selectedRequirements));
      setLocalSearchConditions(selectedSearchConditions);
      fetchTagOptions();
    }

    wasVisibleRef.current = isVisible;
  }, [
    isVisible,
    selectedPriorities,
    selectedTags,
    selectedStatuses,
    selectedRequirements,
    selectedSearchConditions,
    fetchTagOptions,
  ]);

  useEffect(() => {
    if (focusRequirementIndexRef.current !== null) {
      requirementInputRefs.current[focusRequirementIndexRef.current]?.focus();
      focusRequirementIndexRef.current = null;
    }
  }, [localRequirements]);

  const pendingSearchConditions = useMemo(
    () =>
      showSearchConditions
        ? normalizeSearchConditions(localSearchConditions)
        : EMPTY_SEARCH_CONDITIONS,
    [showSearchConditions, localSearchConditions],
  );

  const priorityOptions = useMemo(
    () => [
      { value: STATUS_TYPES.BLOCKER, label: formatMessage(priorityMessages.priorityBlocker) },
      { value: STATUS_TYPES.CRITICAL, label: formatMessage(priorityMessages.priorityCritical) },
      { value: STATUS_TYPES.HIGH, label: formatMessage(priorityMessages.priorityHigh) },
      { value: STATUS_TYPES.MEDIUM, label: formatMessage(priorityMessages.priorityMedium) },
      { value: STATUS_TYPES.LOW, label: formatMessage(priorityMessages.priorityLow) },
      {
        value: STATUS_TYPES.UNSPECIFIED,
        label: formatMessage(priorityMessages.priorityUnspecified),
      },
    ],
    [formatMessage],
  );

  const statusOptions = useMemo(
    () =>
      MANUAL_LAUNCH_FILTER_EXECUTION_STATUSES.map((status) => ({
        value: status,
        label: formatMessage(STATUS_OPTION_MESSAGES[status]),
      })),
    [formatMessage],
  );

  const tagDropdownOptions = useMemo(() => {
    const byValue = localSelectedTags.reduce(
      (acc, tag) => {
        if (!acc.has(tag)) {
          acc.set(tag, { value: tag, label: tag });
        }
        return acc;
      },
      new Map(tagOptions.map((option) => [option.value, option])),
    );

    return Array.from(byValue.values());
  }, [tagOptions, localSelectedTags]);

  const pendingRequirements = useMemo(
    () => (showRequirements ? normalizeRequirements(localRequirements) : EMPTY_REQUIREMENTS),
    [showRequirements, localRequirements],
  );

  const handleClearAllFilters = () => {
    setLocalSelectedPriorities([]);
    setLocalSelectedTags([]);
    setLocalSelectedStatuses([]);
    setLocalRequirements(['']);
    setLocalSearchConditions([]);
  };

  const handleApplyFilters = () => {
    const payload: FilterApplyPayload = {
      priorities: localSelectedPriorities,
      tags: localSelectedTags,
      requirements: pendingRequirements,
      statuses: showStatusFilter ? localSelectedStatuses : [],
      searchConditions: pendingSearchConditions,
    };

    onPrioritiesChange(payload.priorities);
    onTagsChange(payload.tags);
    onApply(payload);
    onClose();
  };

  const handleCancel = () => {
    onClose();
  };

  const handlePriorityChange = (value: DropdownSelection) => {
    setLocalSelectedPriorities(ensureArray(value));
  };

  const handleTagsChange = (value: DropdownSelection) => {
    setLocalSelectedTags(ensureArray(value));
  };

  const handleStatusesChange = (value: DropdownSelection) => {
    setLocalSelectedStatuses(ensureArray(value));
  };

  const handleRequirementChange = (index: number) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;
    setLocalRequirements((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleRemoveRequirement = (index: number) => {
    if (localRequirements.length > 1) {
      // The removed row may hold the focused button: move the focus to a remaining field.
      focusRequirementIndexRef.current = Math.min(index, localRequirements.length - 2);
    }
    setLocalRequirements((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : ['']));
  };

  const handleAddRequirement = () => {
    focusRequirementIndexRef.current = localRequirements.length;
    setLocalRequirements((prev) => [...prev, '']);
  };

  const appliedStatuses = showStatusFilter ? selectedStatuses : EMPTY_STATUSES;
  const pendingStatuses = showStatusFilter ? localSelectedStatuses : EMPTY_STATUSES;
  const hasActiveFilters =
    !isEmpty(localSelectedPriorities) ||
    !isEmpty(localSelectedTags) ||
    !isEmpty(pendingStatuses) ||
    localRequirements.some((value) => value.trim()) ||
    localSearchConditions.length > 0;

  const hasChanges = useMemo(() => {
    const applied = {
      priorities: normalizeSelection(selectedPriorities),
      tags: normalizeSelection(selectedTags),
      statuses: normalizeSelection(appliedStatuses),
      requirements: showRequirements ? normalizeRequirements(selectedRequirements) : [],
      searchConditions: showSearchConditions
        ? normalizeSearchConditions(selectedSearchConditions)
        : EMPTY_SEARCH_CONDITIONS,
    };
    const pending = {
      priorities: normalizeSelection(localSelectedPriorities),
      tags: normalizeSelection(localSelectedTags),
      statuses: normalizeSelection(pendingStatuses),
      requirements: pendingRequirements,
      searchConditions: pendingSearchConditions,
    };

    return !isEqual(applied, pending);
  }, [
    localSelectedPriorities,
    localSelectedTags,
    selectedPriorities,
    selectedTags,
    appliedStatuses,
    pendingStatuses,
    selectedRequirements,
    pendingRequirements,
    showRequirements,
    selectedSearchConditions,
    pendingSearchConditions,
    showSearchConditions,
  ]);

  const titleComponent = (
    <div className={cx('filter-title')}>{formatMessage(commonMessages.filterTitle)}</div>
  );

  const contentComponent = (
    <div className={cx('filter-content')}>
      {showSearchConditions && (
        <SearchConditions conditions={localSearchConditions} onChange={setLocalSearchConditions} />
      )}
      {showStatusFilter && (
        <div className={cx('filter-section')}>
          <div className={cx('filter-label')}>{formatMessage(messages.status)}</div>
          <Dropdown
            options={statusOptions}
            value={localSelectedStatuses}
            onChange={handleStatusesChange}
            placeholder={formatMessage(messages.selectExecutionStatuses)}
            renderOption={renderStatusOption}
            multiSelect
            clearable
          />
        </div>
      )}
      <div className={cx('filter-section')}>
        <div className={cx('filter-label')}>{formatMessage(commonMessages.priority)}</div>
        <Dropdown
          options={priorityOptions}
          value={localSelectedPriorities}
          onChange={handlePriorityChange}
          placeholder={formatMessage(messages.selectPriority)}
          renderOption={renderPriorityOption}
          multiSelect
          clearable
        />
      </div>
      <div className={cx('filter-section')}>
        <div className={cx('filter-label')}>{formatMessage(commonMessages.tags)}</div>
        <Dropdown
          options={tagDropdownOptions}
          value={localSelectedTags}
          onChange={handleTagsChange}
          placeholder={formatMessage(messages.selectTags)}
          multiSelect
          isMultiSelectWithTags
          clearable
        />
      </div>
      {showRequirements && (
        <div className={cx('filter-section')}>
          <div className={cx('requirements-header')}>
            <div className={cx('filter-label')}>{formatMessage(messages.requirements)}</div>
            <div className={cx('requirements-help-text')}>
              {formatMessage(messages.requirementsHelpText)}
            </div>
          </div>
          <div className={cx('requirements-fields')}>
            {localRequirements.map((value, index) => (
              // eslint-disable-next-line react/no-array-index-key -- the fields have no stable id
              <div key={index} className={cx('requirement-row')}>
                <FieldText
                  ref={(element: HTMLInputElement | null) => {
                    requirementInputRefs.current[index] = element;
                  }}
                  className={cx('requirement-field')}
                  value={value}
                  onChange={handleRequirementChange(index)}
                  placeholder={formatMessage(messages.requirementPlaceholder)}
                  aria-label={formatMessage(messages.requirementFieldLabel, { number: index + 1 })}
                  title={value}
                  defaultWidth={false}
                />
                <Button
                  variant="ghost"
                  adjustWidthOn="content"
                  className={cx('requirement-remove')}
                  onClick={() => handleRemoveRequirement(index)}
                  aria-label={formatMessage(messages.removeRequirement)}
                >
                  <CloseIcon />
                </Button>
              </div>
            ))}
          </div>
          <Button
            variant="text"
            adjustWidthOn="content"
            icon={<PlusIcon />}
            onClick={handleAddRequirement}
            className={cx('add-requirement')}
          >
            {formatMessage(messages.addRequirement)}
          </Button>
        </div>
      )}
    </div>
  );

  const footerComponent = (
    <div className={cx('filter-footer')}>
      <div className={cx('footer-left')}>
        <Button
          variant="ghost"
          onClick={handleClearAllFilters}
          className={cx('clear-button')}
          disabled={!hasActiveFilters}
        >
          {formatMessage(commonMessages.clearAllFilters)}
        </Button>
      </div>
      <div className={cx('footer-right')}>
        <Button variant="ghost" onClick={handleCancel} className={cx('cancel-button')}>
          {formatMessage(commonMessages.cancel)}
        </Button>
        <Button
          variant="primary"
          onClick={handleApplyFilters}
          className={cx('apply-button')}
          disabled={!hasChanges}
        >
          {formatMessage(commonMessages.apply)}
        </Button>
      </div>
    </div>
  );

  return (
    <>
      {isVisible &&
        createPortal(
          <div>
            <SidePanel
              className={cx('filter-side-panel')}
              overlayClassName={cx('filter-overlay')}
              title={titleComponent}
              contentComponent={contentComponent}
              footerComponent={footerComponent}
              isOpen={isVisible}
              onClose={onClose}
              closeButtonAriaLabel={formatMessage(commonMessages.closePanel)}
              side="right"
              showOverlay
              allowCloseOutside={!hasChanges}
            />
          </div>,
          document.body,
        )}
    </>
  );
};

export const FilterSidePanel = memo(FilterSidePanelComponent);
