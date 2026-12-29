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

interface ProjectUsersResponse {
  content?: { id: number; fullName?: string }[];
}

export type UserFullNames = Record<number, string | undefined>;

const noNames: UserFullNames = {};

// For the places where the API sends only the login.
// Users who are not assigned to the project are not returned.
export const useProjectUsersFullNames = (logins: (string | undefined)[]): UserFullNames => {
  const projectKey = String(useSelector(projectKeySelector) ?? '');
  const [fullNames, setFullNames] = useState<UserFullNames>(noNames);
  // a string, so that the request is repeated only when the set of users changes
  const loginsFilter = Array.from(new Set(logins.filter((login): login is string => !!login)))
    .sort((first, second) => first.localeCompare(second))
    .join(',');

  useEffect(() => {
    if (!projectKey || !loginsFilter) {
      return undefined;
    }

    let cancelled = false;

    void fetch<ProjectUsersResponse>(URLS.projectUsers(projectKey), {
      params: {
        'filter.in.user': loginsFilter,
        'page.size': loginsFilter.split(',').length,
      },
    })
      .then(({ content = [] }) => {
        if (!cancelled) {
          setFullNames(Object.fromEntries(content.map(({ id, fullName }) => [id, fullName])));
        }
      })
      // the avatar letter falls back to the login
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [projectKey, loginsFilter]);

  return fullNames;
};
