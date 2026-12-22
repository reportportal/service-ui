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

import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import { PLUGIN_TIERS } from 'common/constants/pluginTiers';
import { PluginBadge, BADGE_TONES } from '../pluginBadge';
import { PluginTrustMark } from '../pluginTrustMark';

const messages = defineMessages({
  // the same words the catalogue row uses for the same axis
  premium: {
    id: 'PluginItem.premium',
    defaultMessage: 'Premium',
  },
});

/**
 * Who stands behind the plugin and what it costs, beside its name: "{name} [trust mark] [Premium]"
 * on both plugin pages, as every frame of 02 · Plugin Detail draws it. Public is the ordinary case
 * and gets no pill.
 */
export const PluginTierMarks = ({ trust = null, tier = null }) => {
  const { formatMessage } = useIntl();

  return (
    <>
      <PluginTrustMark trust={trust} />
      {tier === PLUGIN_TIERS.PREMIUM && (
        // the catalogue row's own pill (Figma: "Premium", dark purple, mixed case), so a plugin is
        // badged the same way in the list and on its page
        <PluginBadge
          tone={BADGE_TONES.PREMIUM_LABEL}
          data-automation-id="pluginBadge"
          data-badge={PLUGIN_TIERS.PREMIUM}
        >
          {formatMessage(messages.premium)}
        </PluginBadge>
      )}
    </>
  );
};

PluginTierMarks.propTypes = {
  trust: PropTypes.string,
  /** The access tier: premium draws the pill. */
  tier: PropTypes.string,
};
