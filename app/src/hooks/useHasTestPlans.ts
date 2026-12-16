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

import { useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { projectKeySelector } from 'controllers/project';
import { MILESTONE_LINKED_PLANS_FILTER } from 'controllers/testPlan/constants';
import type { TestPlanPageDto } from 'controllers/testPlan/types';

// The "Add to Test Plan" modal only lets a user pick from test plans that are
// linked to a milestone (see AddTestCasesToTestPlanModal, `filter.ex.milestoneId=true`),
// since a test plan can exist without any milestone. This cache must check the same
// source, otherwise the button could be enabled while the modal's dropdown is empty.
// Creating a plan with a milestone, setting a plan's milestone, deleting a plan, and saving or
// deleting a milestone in this tab reset the cache; the short TTL covers changes made elsewhere
// (other tabs or users).
export const HAS_TEST_PLANS_CACHE_TTL = 10 * 1000;

// Whether at least one test plan is linked to a milestone: a single request for one plan.
export const hasMilestoneTestPlans = async (projectKey: string): Promise<boolean> => {
  const response = await fetch<TestPlanPageDto>(
    URLS.testPlan(projectKey, { ...MILESTONE_LINKED_PLANS_FILTER, limit: 1, offset: 0 }),
  );

  return response.page.totalElements > 0;
};

let cachedProjectKey: string | null = null;
let cachedPromise: Promise<boolean> | null = null;
let cachedAt = 0;

export const getHasTestPlansPromise = (projectKey: string): Promise<boolean> => {
  if (
    cachedProjectKey === projectKey &&
    cachedPromise !== null &&
    Date.now() - cachedAt < HAS_TEST_PLANS_CACHE_TTL
  ) {
    return cachedPromise;
  }

  cachedProjectKey = projectKey;
  cachedAt = Date.now();
  cachedPromise = hasMilestoneTestPlans(projectKey).catch(() => {
    cachedProjectKey = null;
    cachedPromise = null;
    return false;
  });

  return cachedPromise;
};

// Mounted useHasTestPlans hooks check again when the cache is reset.
const resetListeners = new Set<() => void>();

export const resetHasTestPlansCache = () => {
  cachedProjectKey = null;
  cachedPromise = null;
  resetListeners.forEach((listener) => listener());
};

export const useHasTestPlans = () => {
  const projectKey = useSelector(projectKeySelector);
  const [hasTestPlans, setHasTestPlans] = useState(false);
  const [isCheckingTestPlansExistence, setIsCheckingTestPlansExistence] = useState(true);
  const [resetCount, setResetCount] = useState(0);

  useEffect(() => {
    const listener = () => setResetCount((count) => count + 1);

    resetListeners.add(listener);

    return () => {
      resetListeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!projectKey) {
      setHasTestPlans(false);
      setIsCheckingTestPlansExistence(false);
      return;
    }

    let isCancelled = false;
    setHasTestPlans(false);
    setIsCheckingTestPlansExistence(true);

    getHasTestPlansPromise(projectKey).then((result) => {
      if (!isCancelled) {
        setHasTestPlans(result);
        setIsCheckingTestPlansExistence(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [projectKey, resetCount]);

  return { hasTestPlans, isCheckingTestPlansExistence };
};
