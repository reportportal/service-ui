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

import { getBasicClickEventParameters, getBasicEventParameters } from '../common/ga4Utils';

const LAUNCHES = 'launches';
const PLACE_EMPTY_STATE = 'launches_empty_state';

// events 56-58; kind, organization_id, auto_analysis, pattern_analysis, project_id and the others are added to every
// project event by the analytics wrapper
export const LAUNCHES_EMPTY_STATE_EVENTS = {
  CLICK_GENERATE_DEMO_DATA: {
    ...getBasicClickEventParameters(LAUNCHES),
    place: PLACE_EMPTY_STATE,
    element_name: 'button_generate_demo_data',
  },
  clickLink: (linkName: string) => ({
    ...getBasicClickEventParameters(LAUNCHES),
    place: PLACE_EMPTY_STATE,
    link_name: linkName,
  }),
  VIEW_EMPTY_STATE: {
    ...getBasicEventParameters('view_empty_state', LAUNCHES),
    place: PLACE_EMPTY_STATE,
  },
};
