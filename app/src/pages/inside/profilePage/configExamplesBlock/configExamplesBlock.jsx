/*
 * Copyright 2023 EPAM Systems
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
import classNames from 'classnames/bind';
import { useSelector } from 'react-redux';
import { ContainerWithTabs } from 'components/main/containerWithTabs';
import { urlProjectSlugSelector } from 'controllers/pages';
import { projectKeySelector } from 'controllers/project';
import styles from './configExamplesBlock.scss';
import { BlockContainerBody } from '../blockContainer';

import { TabsConfig } from './tabsConfig';

const cx = classNames.bind(styles);

const PROJECT_KEY_PLACEHOLDER = '<projectKey from Project settings > General>';

export const ConfigExamplesBlock = () => {
  const projectSlug = useSelector(urlProjectSlugSelector);
  const currentProjectKey = useSelector(projectKeySelector);
  // the store keeps the last opened project, so outside a project its key must not be shown
  const projectKey = (projectSlug && currentProjectKey) || PROJECT_KEY_PLACEHOLDER;

  return (
    <div className={cx('config-example-block')}>
      <BlockContainerBody>
        <div className={cx('content-container')}>
          <ContainerWithTabs
            data={[
              TabsConfig.javaConfig(projectKey),
              TabsConfig.pythonConfig(projectKey),
              TabsConfig.dotNetConfig(projectKey),
              TabsConfig.nodejsConfig(projectKey),
              TabsConfig.rubyConfig(projectKey),
            ]}
          />
        </div>
      </BlockContainerBody>
    </div>
  );
};
