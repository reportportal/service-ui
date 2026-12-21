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

import { useCallback, useState, type ComponentType, type ReactNode } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ExtensionLoader } from 'components/extensionLoader';
import { manualExecutionExtensionsSelector } from 'controllers/plugins/uiExtensions/selectors';
import { updateManualLaunchExecutionStatusAction } from 'controllers/manualLaunch';
import { PROJECT_SETTINGS_TAB_PAGE } from 'controllers/pages';
import { INTEGRATIONS } from 'common/constants/settingsTabs';
import { projectInfoIdSelector, projectKeySelector } from 'controllers/project';
import { activeOrganizationIdSelector } from 'controllers/organization';
import { userIdSelector, userInfoSelector } from 'controllers/user';
import { useManualLaunchId, useProjectDetails } from 'hooks/useTypedSelector';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { ExecutionStatus } from 'types/testCase';
import { ExtensionsContext, RefreshContext, type ExecutionExtension } from './executionExtensions';

type Manifest = { pluginName: string; payload: { name: string } };
type Register = (key: string, extension: ExecutionExtension) => () => void;
// Expose an opaque session identity without passing the user profile to extensions.
const sessionKeys = new WeakMap<object, object>();
function sessionKeyFor(user: object) {
  let key = sessionKeys.get(user);
  if (!key) {
    key = {};
    sessionKeys.set(user, key);
  }
  return key;
}

function Entry({
  extension,
  id,
  publish,
  refresh,
}: {
  extension: Manifest;
  id: string;
  publish: Register;
  refresh: () => void;
}) {
  const dispatch = useDispatch();
  const projectId = useSelector(projectInfoIdSelector);
  const projectKey = useSelector(projectKeySelector);
  const orgId = useSelector(activeOrganizationIdSelector);
  const userId = useSelector(userIdSelector);
  const sessionKey = sessionKeyFor(useSelector(userInfoSelector) as object);
  const launchId = String(useManualLaunchId() || '');
  const { organizationSlug, projectSlug } = useProjectDetails();
  const { canManageExecutions, canRunPluginCommands, canUpdateSettings } = useUserPermissions();
  const register = useCallback((value: ExecutionExtension) => publish(id, value), [id, publish]);
  const { pluginName } = extension;
  const openSettings = () => {
    if (canUpdateSettings) {
      dispatch({
        type: PROJECT_SETTINGS_TAB_PAGE,
        payload: { organizationSlug, projectSlug, settingsTab: INTEGRATIONS },
        meta: { query: { subPage: pluginName } },
      });
    }
  };
  const updateStatus = (executionId: number, status: ExecutionStatus) =>
    new Promise<boolean>((resolve) => {
      if (!canManageExecutions || !Object.values(ExecutionStatus).includes(status)) {
        resolve(false);
        return;
      }
      dispatch(
        updateManualLaunchExecutionStatusAction({
          projectKey,
          launchId,
          executionId,
          status,
          onSuccess: () => resolve(true),
          onFinally: () => resolve(false),
        }),
      );
    });
  return (
    <ExtensionLoader
      key={JSON.stringify([userId, projectKey, launchId])}
      extension={extension}
      {...{
        pluginName,
        sessionKey,
        projectId,
        projectKey,
        userId,
        orgId,
        launchId,
        canManageExecutions,
        canRunPluginCommands,
        canUpdateSettings,
        openSettings,
        updateStatus,
        register,
        refresh,
      }}
    />
  );
}
function Provider({ children }: { children: ReactNode }) {
  const manifests: Manifest[] = useSelector(manualExecutionExtensionsSelector);
  const [extensions, setExtensions] = useState<Record<string, ExecutionExtension>>({});
  const [listeners] = useState(() => new Set<() => void>());
  const refresh = useCallback(() => listeners.forEach((listener) => listener()), [listeners]);
  const publish = useCallback<Register>((key, value) => {
    setExtensions((current) => ({ ...current, [key]: value }));
    return () =>
      setExtensions((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
  }, []);
  return (
    <RefreshContext.Provider value={listeners}>
      {manifests.map((extension) => {
        const id = JSON.stringify([extension.pluginName, extension.payload.name]);
        return <Entry key={id} id={id} extension={extension} publish={publish} refresh={refresh} />;
      })}
      <ExtensionsContext.Provider value={extensions}>{children}</ExtensionsContext.Provider>
    </RefreshContext.Provider>
  );
}
export function withExecutionExtensions(Page: ComponentType) {
  return function ExtendedPage() {
    return (
      <Provider>
        <Page />
      </Provider>
    );
  };
}
