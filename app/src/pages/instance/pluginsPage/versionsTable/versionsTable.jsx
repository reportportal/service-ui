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

import { useState } from 'react';
import PropTypes from 'prop-types';
import { defineMessages, useIntl } from 'react-intl';
import classNames from 'classnames/bind';
import { Button, ChevronDownDropdownIcon, DownloadIcon } from '@reportportal/ui-kit';
import { VersionMark, VERSION_MARK_TONES } from '../versionMark';
import { RegistryMarkdown } from '../registryMarkdown';
import { formatAdvisorySeverity } from '../advisorySeverity';
import { withSingleFullStops } from '../pluginMarketplaceBlocks/utils';
import {
  sortVersionsNewestFirst,
  compareVersions,
  findOfferedVersion,
  isLowSeverityAdvisory,
  FAILED_BOUNDS,
} from './utils';
import styles from './versionsTable.scss';

const cx = classNames.bind(styles);

// An operator's reason is free text and may or may not end its sentence; the tooltip sentences
// carry on after it, so it gets a full stop when it has none. Blank counts as no reason.
const asSentence = (text) => {
  const trimmed = (text || '').trim();

  return !trimmed || /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
};

const messages = defineMessages({
  header: {
    id: 'PluginMarketplaceBlocks.versions',
    defaultMessage: 'Versions',
  },
  description: {
    id: 'VersionsTable.description',
    defaultMessage:
      'All versions published to the marketplace. Expand a version for its release notes, where provided.',
  },
  // The cut is this page's decision, not the registry's, and saying so is not optional: an admin
  // who sees ten of twenty-four and is told nothing concludes the other fourteen were withdrawn.
  descriptionTruncated: {
    id: 'VersionsTable.descriptionTruncated',
    defaultMessage:
      'The {shown} most recent versions published to the marketplace. The older ones are still'
      + ' installable — the list is shortened here, not the history. Expand a version for its'
      + ' release notes, where provided.',
  },
  showAll: {
    id: 'VersionsTable.showAll',
    defaultMessage: 'Show All {total} Versions',
  },
  columnVersion: {
    id: 'VersionsTable.columnVersion',
    defaultMessage: 'Version',
  },
  columnReleased: {
    id: 'VersionsTable.columnReleased',
    defaultMessage: 'Released',
  },
  install: {
    id: 'PluginItem.install',
    defaultMessage: 'Install',
  },
  upgrade: {
    id: 'VersionsTable.upgrade',
    defaultMessage: 'Upgrade',
  },
  downgrade: {
    id: 'VersionsTable.downgrade',
    defaultMessage: 'Downgrade',
  },
  currentVersion: {
    id: 'PluginMarketplaceBlocks.installedVersion',
    defaultMessage: 'Current version',
  },
  blocked: {
    id: 'PluginMarketplaceBlocks.blockedVersion',
    defaultMessage: 'Blocked',
  },
  releaseNotes: {
    id: 'VersionsTable.releaseNotes',
    defaultMessage: 'Release notes',
  },
  noReleaseNotes: {
    id: 'VersionsTable.noReleaseNotes',
    defaultMessage: 'No changes were documented for this version.',
  },
  // Which bound failed is service-api's to say (`failedBound`); nothing here reads the range to
  // work it out. With no bound named, the range is quoted as the server sent it.
  failedLower: {
    id: 'VersionsTable.failedLower',
    defaultMessage: 'Needs a newer ReportPortal release ({requires}).',
  },
  failedUpper: {
    id: 'VersionsTable.failedUpper',
    defaultMessage: "Doesn't support this ReportPortal release yet ({requires}).",
  },
  failedCeiling: {
    id: 'VersionsTable.failedCeiling',
    defaultMessage: 'Capped by the marketplace operator: {reason}',
  },
  failedCeilingNoReason: {
    id: 'VersionsTable.failedCeilingNoReason',
    defaultMessage: 'Capped by the marketplace operator ({ceiling}).',
  },
  requiresAsGiven: {
    id: 'VersionsTable.requiresAsGiven',
    defaultMessage: 'Supports ReportPortal {requires}.',
  },
  instanceRuns: {
    id: 'VersionsTable.instanceRuns',
    defaultMessage: 'This instance runs {productVersion}.',
  },
  incompatibleNoRelease: {
    id: 'VersionsTable.incompatibleNoRelease',
    defaultMessage: "This version doesn't run on the release this instance uses.",
  },
  cappedByMarketplace: {
    id: 'VersionsTable.cappedByMarketplace',
    defaultMessage:
      'The marketplace limits the ReportPortal releases this version supports ({ceiling}). Their' +
      ' reason: {reason}',
  },
  cappedByMarketplaceNoReason: {
    id: 'VersionsTable.cappedByMarketplaceNoReason',
    defaultMessage:
      'The marketplace limits the ReportPortal releases this version supports ({ceiling}).',
  },
  blockedWithReason: {
    id: 'VersionsTable.blockedWithReason',
    defaultMessage:
      "Blocked on {blockedAt}: {reason} It keeps running, but can't be reinstalled or downgraded"
      + ' to.',
  },
  blockedOn: {
    id: 'VersionsTable.blockedOn',
    defaultMessage:
      "Blocked on {blockedAt}. It keeps running, but can't be reinstalled or downgraded to.",
  },
  blockedUndated: {
    id: 'VersionsTable.blockedUndated',
    defaultMessage:
      "Blocked by the marketplace. It keeps running, but can't be reinstalled or downgraded to.",
  },
  // No "upgrade to" or "fixed in": the registry does not say which version fixes an advisory, and
  // the version on offer may carry one of its own.
  advisoryNoUpgrade: {
    id: 'VersionsTable.advisoryNoUpgrade',
    defaultMessage: 'A {severity} security advisory was attached on {attachedAt}.',
  },
});

/**
 * How many rows the table shows before it offers the rest. Ten is the design's number, and the
 * reason is the page rather than the data: everything below this block — the uninstall action, the
 * documentation links — has to stay reachable without a long scroll past a history nobody opened
 * the page for.
 */
const MAX_ROWS_BEFORE_TRUNCATION = 10;

const ROW_ACTIONS = {
  INSTALL: 'INSTALL',
  UPGRADE: 'UPGRADE',
  DOWNGRADE: 'DOWNGRADE',
};

/**
 * Which way this version moves the instance. With nothing installed every row installs; otherwise
 * the row is the one running, a step forward, or a step back.
 */
const rowAction = (version, installedVersion) => {
  if (!installedVersion) {
    return ROW_ACTIONS.INSTALL;
  }
  if (version === installedVersion) {
    return null;
  }

  return compareVersions(version, installedVersion) > 0
    ? ROW_ACTIONS.UPGRADE
    : ROW_ACTIONS.DOWNGRADE;
};

const ACTION_MESSAGE = {
  [ROW_ACTIONS.INSTALL]: messages.install,
  [ROW_ACTIONS.UPGRADE]: messages.upgrade,
  [ROW_ACTIONS.DOWNGRADE]: messages.downgrade,
};

/**
 * Every version the registry published, and what each of them means for this instance.
 *
 * <p>A row carries two marks that are deliberately different colours and different questions. The
 * amber one says this build does not run here — the action is dead and the tooltip names the range
 * it wants beside the release this instance reports. The red one says the build runs but is under
 * a security advisory, and there the action stays alive: taking it is the user's call, and refusing
 * to let them move off a vulnerable version would be the worse answer.
 *
 * <p>Release notes are per version in the design and per *latest version* on the wire, so an
 * expanded row shows notes when it is the version the changelog belongs to and the "nothing was
 * documented" panel otherwise. That is not a placeholder: the empty panel is its own frame, and the
 * two states are honest about what the registry actually published.
 */
export const VersionsTable = ({
  versions,
  installedVersion = null,
  productVersion = null,
  changelog = null,
  onUseVersion = null,
  installing = false,
  removed = false,
  description = null,
  locked = false,
}) => {
  const { formatMessage, formatDate } = useIntl();
  const ordered = sortVersionsNewestFirst(versions);
  // The version on offer, as service-api walks it: the newest row above the installed one that is
  // known to run here and is not blocked. When the newest build does not run here this is an older
  // one, so it is not simply the top row.
  const offeredVersion = findOfferedVersion(versions, installedVersion);
  // FR-A-04 asks the detail page to expose the changelog of the version on offer without the reader
  // having to find it, so that row opens on load. With nothing on offer the newest build still
  // opens when it is above the installed one; with nothing installed, or already on the newest
  // build, no row is more interesting than any other and the table starts closed.
  const newerThanInstalled =
    offeredVersion
    || (installedVersion && ordered.length > 0 && compareVersions(ordered[0].version, installedVersion) > 0
      ? ordered[0].version
      : null);
  const [expanded, setExpanded] = useState(newerThanInstalled);
  const [showingAll, setShowingAll] = useState(false);
  // A plugin with two dozen versions would otherwise push the uninstall block and the docs footer
  // far below the fold, so the page shows the most recent handful and offers the rest. Nothing in
  // the contract caps the list — the registry sends every version — so this is presentation only.
  const truncated = !showingAll && ordered.length > MAX_ROWS_BEFORE_TRUNCATION;
  // The row on offer opens on load, so it must be on screen: when ten or more newer builds are
  // ineligible it sits below the cut, and the table reveals just enough rows to reach it.
  const offeredIndex = ordered.findIndex((entry) => entry.version === offeredVersion);
  const shown = truncated
    ? ordered.slice(0, Math.max(MAX_ROWS_BEFORE_TRUNCATION, offeredIndex + 1))
    : ordered;

  if (versions.length === 0) {
    return null;
  }

  // B4: a version with no known publish date shows no date rather than a guessed or broken one
  const day = (value) =>
    value && !Number.isNaN(Date.parse(value))
      ? formatDate(value, { day: 'numeric', month: 'short', year: 'numeric' })
      : '';

  // the operator's cap is why `requires` is narrower than the author declared, so it goes with
  // the verdict wherever one is shown, and stands alone on a version it does not affect here
  const cappedNote = (entry) => {
    if (!entry.ceiling) {
      return null;
    }
    const reason = asSentence(entry.ceilingReason);

    return formatMessage(
      reason ? messages.cappedByMarketplace : messages.cappedByMarketplaceNoReason,
      { ceiling: entry.ceiling, reason },
    );
  };

  // Why a version does not run here, in the bound service-api says failed. Without one, the range
  // as the server sent it; without even that, only that it does not run.
  const incompatibleReason = (entry) => {
    const { requires, ceiling } = entry;
    const ceilingReason = asSentence(entry.ceilingReason);
    let reason = null;

    switch (entry.failedBound) {
      case FAILED_BOUNDS.LOWER:
        reason = requires && formatMessage(messages.failedLower, { requires });
        break;
      case FAILED_BOUNDS.UPPER:
        reason = requires && formatMessage(messages.failedUpper, { requires });
        break;
      case FAILED_BOUNDS.CEILING:
        if (ceilingReason) {
          reason = formatMessage(messages.failedCeiling, { reason: ceilingReason });
        } else if (ceiling) {
          reason = formatMessage(messages.failedCeilingNoReason, { ceiling });
        }
        break;
      default:
        reason = requires && formatMessage(messages.requiresAsGiven, { requires });
    }

    if (!reason) {
      return formatMessage(messages.incompatibleNoRelease);
    }

    const runs = productVersion ? formatMessage(messages.instanceRuns, { productVersion }) : null;
    // a ceiling named as the failed bound has already been explained; any other verdict still
    // carries the cap that narrowed it
    const cap = entry.failedBound === FAILED_BOUNDS.CEILING ? null : cappedNote(entry);

    return [reason, runs, cap].filter(Boolean).join(' ');
  };

  const blockedReason = (entry) => {
    if (!entry.blockedAt) {
      return formatMessage(messages.blockedUndated);
    }
    const blockedAt = day(entry.blockedAt);

    const reason = asSentence(entry.blockReason);

    return withSingleFullStops(
      reason
        ? formatMessage(messages.blockedWithReason, { blockedAt, reason })
        : formatMessage(messages.blockedOn, { blockedAt }),
    );
  };

  const advisoryReason = ({ advisory }) =>
    withSingleFullStops(
      formatMessage(messages.advisoryNoUpgrade, {
        severity: formatAdvisorySeverity(formatMessage, advisory.severity),
        attachedAt: day(advisory.attachedAt),
      }),
    );

  /**
   * Every reason a version carries a mark, the most severe first: a block, then a high or critical
   * advisory, then the rest (it does not run here, a low or medium advisory, the operator's cap).
   */
  const markCauses = (entry) => {
    const lowAdvisory = Boolean(entry.advisory) && isLowSeverityAdvisory(entry.advisory);

    return [
      entry.blocked && {
        tone: VERSION_MARK_TONES.DANGER,
        automationId: 'blockedVersionMark',
        reason: blockedReason(entry),
      },
      entry.advisory &&
        !lowAdvisory && {
          tone: VERSION_MARK_TONES.DANGER,
          automationId: 'advisoryVersionMark',
          reason: advisoryReason(entry),
        },
      entry.compatible === false && {
        tone: VERSION_MARK_TONES.INCOMPATIBLE,
        automationId: 'incompatibleVersionMark',
        reason: incompatibleReason(entry),
      },
      lowAdvisory && {
        tone: VERSION_MARK_TONES.INCOMPATIBLE,
        automationId: 'advisoryVersionMark',
        reason: advisoryReason(entry),
      },
      entry.compatible !== false &&
        entry.ceiling && {
          tone: VERSION_MARK_TONES.NEUTRAL,
          automationId: 'cappedVersionMark',
          reason: cappedNote(entry),
        },
    ].filter(Boolean);
  };

  // One mark per row, in the colour of the most severe cause, as the design draws it: three
  // identical triangles side by side said only that something was wrong, not what. The tooltip
  // lists every cause, most severe first.
  const renderMark = (entry) => {
    const causes = markCauses(entry);
    if (causes.length === 0) {
      return null;
    }
    const [top] = causes;

    return (
      <VersionMark
        tone={top.tone}
        automationId={top.automationId}
        tooltipContent={causes.map(({ reason }) => reason).join('<br />')}
      />
    );
  };

  const renderInstalledState = () => (
    <span className={cx('state')} data-automation-id="installedVersionMarker">
      {formatMessage(messages.currentVersion)}
    </span>
  );

  const renderAction = (entry) => {
    // "Current version" is a state, not an action: a page that offers no version changes — a
    // removed plugin, or one that is not in the marketplace at all — still says which version is
    // running. Only the offers are withheld.
    const isInstalled = Boolean(installedVersion) && entry.version === installedVersion;
    if (removed || !onUseVersion) {
      return isInstalled ? renderInstalledState() : null;
    }
    // A blocked version keeps whatever the row would otherwise say — it is still the current one
    // if it is installed — and simply offers nothing. What happened to it is the mark's to explain,
    // beside the version it happened to, rather than a word where an action would be.
    if (entry.blocked) {
      return rowAction(entry.version, installedVersion) ? null : renderInstalledState();
    }

    const action = rowAction(entry.version, installedVersion);
    if (!action) {
      return renderInstalledState();
    }

    return (
      <Button
        variant="text"
        adjustWidthOn="content"
        data-automation-id="useVersionAction"
        data-action={action}
        icon={<DownloadIcon />}
        disabled={locked || installing || entry.compatible === false}
        onClick={() => onUseVersion(entry.version)}
      >
        {formatMessage(ACTION_MESSAGE[action])}
      </Button>
    );
  };

  let defaultDescription = formatMessage(messages.description);
  if (truncated) {
    defaultDescription = formatMessage(messages.descriptionTruncated, { shown: shown.length });
  }

  return (
    <section className={cx('versions-table')} data-automation-id="pluginVersions">
      <h3 className={cx('header')}>{formatMessage(messages.header)}</h3>
      <p className={cx('description')}>{description || defaultDescription}</p>
      <div className={cx('columns')} data-automation-id="versionsColumns">
        <span className={cx('column')}>{formatMessage(messages.columnVersion)}</span>
        <span className={cx('column')}>{formatMessage(messages.columnReleased)}</span>
        <span />
      </div>
      {shown.map((entry) => {
        // The wire carries release notes for one version only, so only that row expands: a
        // chevron on every row would promise notes the registry never sent.
        const hasNotes = Boolean(changelog) && changelog.version === entry.version;
        // State. No Changelog (27357:14155): with no changelog at all, the row on offer still
        // opens, and says nothing was documented for it
        const expandable = hasNotes || (!changelog && entry.version === newerThanInstalled);
        const isOpen = expandable && expanded === entry.version;
        const notes = hasNotes ? changelog.lines || [] : [];

        return (
          <div
            key={entry.version}
            className={cx('version')}
            data-automation-id="pluginVersionRow"
            data-version={entry.version}
          >
            <div className={cx('row')}>
              <span className={cx('cell', 'version-cell')}>
                {expandable ? (
                  <button
                    type="button"
                    className={cx('chevron', { open: isOpen })}
                    aria-expanded={isOpen}
                    aria-label={entry.version}
                    data-automation-id="expandVersion"
                    onClick={() => setExpanded(isOpen ? null : entry.version)}
                  >
                    <ChevronDownDropdownIcon />
                  </button>
                ) : (
                  // keeps the version numbers in one column whether or not a row expands
                  <span className={cx('chevron-placeholder')} />
                )}
                <span className={cx('number')}>{entry.version}</span>
                {renderMark(entry)}
              </span>
              <span className={cx('cell', 'date-cell')}>{day(entry.publishedAt)}</span>
              <span className={cx('cell', 'action-cell')}>{renderAction(entry)}</span>
            </div>
            {isOpen && (
              <div className={cx('notes')} data-automation-id="versionReleaseNotes">
                <h4 className={cx('notes-header')}>{formatMessage(messages.releaseNotes)}</h4>
                {notes.length > 0 ? (
                  // the registry's markdown, under the h4 above
                  <RegistryMarkdown
                    lines={notes}
                    headingLevel={5}
                    data-automation-id="releaseNotesBody"
                  />
                ) : (
                  <p className={cx('notes-empty')} data-automation-id="noReleaseNotes">
                    {formatMessage(messages.noReleaseNotes)}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      })}
      {/* In place: there is no versions page to navigate to, and an admin comparing two versions
          should not lose the row they were reading to see the rest. */}
      {truncated && (
        <button
          type="button"
          className={cx('show-all')}
          data-automation-id="showAllVersions"
          onClick={() => setShowingAll(true)}
        >
          {formatMessage(messages.showAll, { total: ordered.length })}
        </button>
      )}
    </section>
  );
};

VersionsTable.propTypes = {
  versions: PropTypes.arrayOf(
    PropTypes.shape({
      version: PropTypes.string.isRequired,
      publishedAt: PropTypes.string,
      blocked: PropTypes.bool,
      /** service-api's verdict. Absent means it could not be decided, which is not a refusal. */
      compatible: PropTypes.bool,
      /** The range the version declares, quoted in the reason. */
      requires: PropTypes.string,
      /** The operator's cap on the range, and the reason given for it. */
      ceiling: PropTypes.string,
      ceilingReason: PropTypes.string,
      advisory: PropTypes.shape({
        severity: PropTypes.string,
        text: PropTypes.string,
        attachedAt: PropTypes.string,
      }),
    }),
  ).isRequired,
  /** The version this instance runs, or null when the plugin is not installed. */
  installedVersion: PropTypes.string,
  /** The release this instance reports, quoted when explaining a refusal. */
  productVersion: PropTypes.string,
  /** Release notes, which the wire carries for one version only. */
  changelog: PropTypes.shape({ version: PropTypes.string, lines: PropTypes.array }),
  /** Null when this page offers no version actions at all. */
  onUseVersion: PropTypes.func,
  installing: PropTypes.bool,
  removed: PropTypes.bool,
  /** Overrides the standard line under the heading, for a table that is not the usual history. */
  description: PropTypes.string,
  /** Premium with no licence here (Available. Premium Locked, 26918:4366): every action is drawn,
   * and none can be taken. */
  locked: PropTypes.bool,
};
