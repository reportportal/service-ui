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

import { isNil } from 'es-toolkit';

import type { TmsMilestoneRS } from 'controllers/milestone';
import { INCOMPLETE_ATTRIBUTE_ERROR } from 'common/utils/validation/constants';

import type {
  Attribute,
  InitialTestPlanLink,
  ManualLaunchTestPlanRQ,
  NewTestPlanRQ,
  TestPlanLinkValues,
  TestPlanOption,
} from '../types';
import { TestPlanChange, TestPlanLinkError, TestPlanLinkMode } from './constants';

interface LinkFormProps {
  initialValues?: Partial<TestPlanLinkValues>;
}

const isNewMode = ({ testPlanMode }: TestPlanLinkValues) => testPlanMode === TestPlanLinkMode.NEW;

const normalizeName = (name: string) => name.trim().toLocaleLowerCase();

export const isTestPlanNameTaken = (name: string, milestone?: TmsMilestoneRS | null): boolean =>
  !!milestone?.testPlans?.some((testPlan) => normalizeName(testPlan.name) === normalizeName(name));

// Edit Launch keeps the linked Test Plan it was opened with, even when that plan has no Milestone.
const keepsInitialTestPlan = (values: TestPlanLinkValues, props?: LinkFormProps) => {
  const initialTestPlanId = props?.initialValues?.testPlan?.id;

  return (
    !isNil(initialTestPlanId) && !isNewMode(values) && values.testPlan?.id === initialTestPlanId
  );
};

/*
 * Field-level validators of the block. redux-form runs them only while their fields are rendered, so
 * the block is validated only where it is shown, and the New fields only in New mode.
 */
export const validateMilestone = (
  milestone: TmsMilestoneRS | null | undefined,
  values: TestPlanLinkValues,
  props?: LinkFormProps,
) =>
  values.linkToTestPlan && !milestone && !keepsInitialTestPlan(values, props)
    ? TestPlanLinkError.SELECT_MILESTONE
    : undefined;

export const validateTestPlan = (
  testPlan: TestPlanOption | null | undefined,
  values: TestPlanLinkValues,
) =>
  values.linkToTestPlan && !isNewMode(values) && !testPlan
    ? TestPlanLinkError.SELECT_TEST_PLAN
    : undefined;

export const validateNewTestPlanName = (name: string | undefined, values: TestPlanLinkValues) => {
  if (!name?.trim()) {
    return TestPlanLinkError.TEST_PLAN_NAME_REQUIRED;
  }

  return isTestPlanNameTaken(name, values.milestone)
    ? TestPlanLinkError.TEST_PLAN_NAME_TAKEN
    : undefined;
};

export const validateNewTestPlanAttributes = (attributes?: Attribute[]) =>
  attributes?.some(({ edited }) => edited) ? INCOMPLETE_ATTRIBUTE_ERROR : undefined;

const toAttributesRQ = (attributes: Attribute[] = []) =>
  attributes.filter(({ key, value }) => key && value).map(({ key, value }) => ({ key, value }));

/**
 * The `testPlan` of the launch request, built from the visible fields only: the chosen Test Plan in
 * Existing mode, the new plan in New mode, or null when the launch is not linked to a Test Plan.
 */
export const getTestPlanLinkRQ = (values: TestPlanLinkValues): ManualLaunchTestPlanRQ | null => {
  if (!values.linkToTestPlan) {
    return null;
  }

  if (!isNewMode(values)) {
    return values.testPlan ? { id: values.testPlan.id } : null;
  }

  if (!values.milestone) {
    return null;
  }

  const { name = '', description, attributes } = values.newTestPlan ?? {};

  return {
    name: name.trim(),
    description: description?.trim() || undefined,
    milestoneId: values.milestone.id,
    attributes: toAttributesRQ(attributes),
  };
};

export const isNewTestPlanRQ = (
  testPlan: ManualLaunchTestPlanRQ | null | undefined,
): testPlan is NewTestPlanRQ => !!testPlan && 'name' in testPlan;

/**
 * The warning of Edit Launch. Turning the link off removes the Test Plan; another Test Plan, or a new
 * one instead of the current one, changes it. A launch without a Test Plan gets "changed" only when an
 * existing Test Plan is chosen.
 */
export const getTestPlanChange = (
  initialTestPlan: Pick<TestPlanOption, 'id'> | null | undefined,
  values: TestPlanLinkValues,
): TestPlanChange | null => {
  const hadTestPlan = !isNil(initialTestPlan?.id);

  if (!values.linkToTestPlan) {
    return hadTestPlan ? TestPlanChange.REMOVED : null;
  }

  if (isNewMode(values)) {
    return hadTestPlan ? TestPlanChange.CHANGED : null;
  }

  const testPlanId = values.testPlan?.id;

  return !isNil(testPlanId) && testPlanId !== initialTestPlan?.id ? TestPlanChange.CHANGED : null;
};

/** Initial values of the block: on, Existing, with the launch's Milestone and Test Plan, or off. */
export const getInitialTestPlanLinkValues = (
  initialLink: InitialTestPlanLink | null,
): TestPlanLinkValues => ({
  linkToTestPlan: !!initialLink,
  testPlanMode: TestPlanLinkMode.EXISTING,
  milestone: initialLink?.milestone ?? null,
  testPlan: initialLink?.testPlan ?? null,
});
