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

import { act } from 'react';
import { mount } from 'enzyme';
import { IntlProvider } from 'react-intl';
import { VersionMark, VERSION_MARK_TONES } from '../versionMark';
import { VersionsTable } from './versionsTable';

// midday UTC, so the day a date renders on is the same in every timezone a CI box might run in
const VERSIONS = [
  { version: '5.6.0', publishedAt: '2025-11-04T12:00:00Z', compatible: true },
  { version: '5.8.0', publishedAt: '2026-03-12T12:00:00Z', compatible: true },
  { version: '5.6.1', publishedAt: '2025-12-18T12:00:00Z', compatible: true },
  { version: '5.7.0', publishedAt: '2026-02-02T12:00:00Z', compatible: true },
];

const render = (props = {}) =>
  mount(
    <IntlProvider locale="en" onError={() => {}}>
      <VersionsTable versions={VERSIONS} onUseVersion={() => {}} {...props} />
    </IntlProvider>,
  );

const find = (scope, id) => scope.find(`[data-automation-id="${id}"]`);
// a release note line comes back as a paragraph of the rendered markdown
const noteLines = (wrapper) =>
  find(wrapper, 'releaseNotesBody')
    .hostNodes()
    .find('p')
    .map((node) => node.text());
const rows = (wrapper) =>
  find(wrapper, 'pluginVersionRow').map((node) => node.prop('data-version'));
const rowFor = (wrapper, version) =>
  find(wrapper, 'pluginVersionRow').filterWhere((node) => node.prop('data-version') === version);
const actionOf = (wrapper, version) => rowFor(wrapper, version).find('button[data-action]').first();
// the marks carry their explanation as tooltip content now, not as the browser's `title`
const tooltipOf = (wrapper, version, automationId) =>
  find(rowFor(wrapper, version), automationId)
    .first()
    .parents(VersionMark)
    .first()
    .prop('tooltipContent');
const expand = (wrapper, version) => {
  act(() => {
    find(rowFor(wrapper, version), 'expandVersion').first().prop('onClick')();
  });
  wrapper.update();
};

describe('VersionsTable', () => {
  // Available. Premium Locked (26918:4366): the actions are drawn, and none can be taken
  test('a locked table shows every action, disabled', () => {
    const onUseVersion = jest.fn();
    const wrapper = render({ locked: true, onUseVersion });
    const actions = find(wrapper, 'useVersionAction').hostNodes();

    expect(actions).toHaveLength(VERSIONS.length);
    expect(actions.everyWhere((node) => node.prop('disabled') === true)).toBe(true);
  });

  describe('Versions. Table. Default', () => {
    // by version, not by publish date: a patch for an older branch can be published after a newer
    // release, and ordering by date would put it above the newest build
    test('newest first, by version rather than by the date it was published', () => {
      expect(rows(render())).toEqual(['5.8.0', '5.7.0', '5.6.1', '5.6.0']);
    });

    test('the columns the design names are there', () => {
      expect(find(render(), 'versionsColumns').first().text()).toBe('VersionReleased');
    });

    test('a row states the date the registry published it', () => {
      expect(rowFor(render(), '5.8.0').text()).toContain('Mar 12, 2026');
    });

    test('with nothing installed every row installs', () => {
      const wrapper = render();

      expect(actionOf(wrapper, '5.8.0').prop('data-action')).toBe('INSTALL');
      expect(actionOf(wrapper, '5.6.0').prop('data-action')).toBe('INSTALL');
    });

    test('against an installed version a row moves forward, back, or is the one running', () => {
      const wrapper = render({ installedVersion: '5.7.0' });

      expect(actionOf(wrapper, '5.8.0').prop('data-action')).toBe('UPGRADE');
      expect(actionOf(wrapper, '5.6.1').prop('data-action')).toBe('DOWNGRADE');
      expect(find(rowFor(wrapper, '5.7.0'), 'installedVersionMarker')).toHaveLength(1);
      expect(find(rowFor(wrapper, '5.7.0'), 'useVersionAction')).toHaveLength(0);
    });

    test('the version picked is the version handed up', () => {
      const posted = [];
      const wrapper = render({ installedVersion: '5.7.0', onUseVersion: (v) => posted.push(v) });

      actionOf(wrapper, '5.6.1').prop('onClick')();

      expect(posted).toEqual(['5.6.1']);
    });

    test('nothing to show, nothing rendered', () => {
      const wrapper = render({ versions: [] });

      expect(find(wrapper, 'pluginVersions')).toHaveLength(0);
      expect(rows(wrapper)).toHaveLength(0);
    });
  });

  /**
   * Plugin Detail. State. Update Available. There is no banner in the design: an available upgrade
   * is information, not a warning, so the page says it by opening the row that matters. FR-A-04
   * asks the detail page to expose the newer version's changelog, and a reader should not have to
   * go looking for it.
   */
  describe('Plugin Detail. State. Update Available', () => {
    const changelog = { version: '5.8.0', lines: ['Fixed a crash.', 'Added custom issue types.'] };

    test('the newer row is already open, with its release notes readable', () => {
      const wrapper = render({ installedVersion: '5.7.0', changelog });

      expect(find(rowFor(wrapper, '5.8.0'), 'versionReleaseNotes')).toHaveLength(1);
      expect(noteLines(wrapper)).toEqual(changelog.lines);
    });

    test('and it is the only one open', () => {
      const wrapper = render({ installedVersion: '5.7.0', changelog });

      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(1);
    });

    test('already on the newest build, nothing is more interesting than anything else', () => {
      const wrapper = render({ installedVersion: '5.8.0', changelog });

      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(0);
    });

    test('with nothing installed the table starts closed', () => {
      const wrapper = render({ changelog });

      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(0);
    });

    // the row that opened is still a row: it closes like any other
    test('the opened row can be closed again', () => {
      const wrapper = render({ installedVersion: '5.7.0', changelog });

      expand(wrapper, '5.8.0');

      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(0);
    });
  });

  /**
   * Versions. History. Full. The registry sends every version; the cut is this page's decision,
   * because a plugin with two dozen releases would otherwise push the uninstall block and the docs
   * footer far below the fold.
   */
  describe('Versions. History. Full', () => {
    // newest first once sorted: 5.24.0 down to 5.1.0
    const many = Array.from({ length: 24 }, (_, i) => ({ version: `5.${i + 1}.0` }));

    test('a long history is shortened to the ten most recent', () => {
      const wrapper = render({ versions: many });

      expect(rows(wrapper)).toHaveLength(10);
      expect(rows(wrapper)[0]).toBe('5.24.0');
      expect(rows(wrapper)[9]).toBe('5.15.0');
    });

    test('the control says how many there really are', () => {
      const wrapper = render({ versions: many });

      expect(find(wrapper, 'showAllVersions').first().text()).toBe('Show All 24 Versions');
    });

    // it reveals what is already on the page: there is no versions page to navigate to, and an
    // admin comparing two versions should not lose the row they were reading
    test('showing all expands the table in place', () => {
      const wrapper = render({ versions: many });

      act(() => {
        find(wrapper, 'showAllVersions').first().prop('onClick')();
      });
      wrapper.update();

      expect(rows(wrapper)).toHaveLength(24);
      expect(find(wrapper, 'showAllVersions')).toHaveLength(0);
    });

    /**
     * Without this an admin who sees ten of twenty-four concludes the other fourteen were
     * withdrawn. They are still installable; only the list is shortened.
     */
    test('the description says the cut is presentational, not a withdrawal', () => {
      const description = render({ versions: many }).find('p').first().text();

      expect(description).toContain('still');
      expect(description).toMatch(/installable/i);
      expect(description).toContain('10');
    });

    test('and says the ordinary thing again once everything is shown', () => {
      const wrapper = render({ versions: many });

      act(() => {
        find(wrapper, 'showAllVersions').first().prop('onClick')();
      });
      wrapper.update();

      expect(wrapper.find('p').first().text()).toBe(
        'All versions published to the marketplace. Expand a version for its release notes, where provided.',
      );
    });

    test('a history that fits is not cut, and offers nothing to expand', () => {
      const wrapper = render({ versions: many.slice(0, 10) });

      expect(rows(wrapper)).toHaveLength(10);
      expect(find(wrapper, 'showAllVersions')).toHaveLength(0);
    });

    // ordering is newest first and the running version is marked where it falls, not moved up
    test('the running version keeps its marker wherever it lands', () => {
      const wrapper = render({ versions: many, installedVersion: '5.20.0' });

      expect(rows(wrapper)[0]).toBe('5.24.0');
      expect(find(rowFor(wrapper, '5.20.0'), 'installedVersionMarker')).toHaveLength(1);
    });
  });

  describe('Versions. Table. Row Expanded', () => {
    const changelog = {
      version: '5.6.1',
      lines: ['Restored compatibility.', 'Fixed a duplicate.'],
    };

    test('an expanded row shows the notes published for that version', () => {
      const wrapper = render({ changelog });

      expand(wrapper, '5.6.1');

      expect(noteLines(wrapper)).toEqual(changelog.lines);
    });

    test('the notes are markdown, set under the row’s own heading', () => {
      const wrapper = render({
        changelog: {
          version: '5.6.1',
          lines: ['# 5.6.1', '* Fixed **a duplicate**', '[issue](javascript:alert(1))'],
        },
      });

      expand(wrapper, '5.6.1');
      const body = find(wrapper, 'releaseNotesBody').hostNodes();

      expect(body.find('h5').text()).toBe('5.6.1');
      expect(body.find('li strong').text()).toBe('a duplicate');
      expect(body.html()).not.toContain('javascript:');
    });

    test('rows are closed until asked', () => {
      const wrapper = render({ changelog });

      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(0);

      expand(wrapper, '5.6.1');

      expect(find(rowFor(wrapper, '5.6.1'), 'versionReleaseNotes')).toHaveLength(1);
    });

    test('expanding the open row closes it again', () => {
      const wrapper = render({ changelog });

      expand(wrapper, '5.6.1');
      expand(wrapper, '5.6.1');

      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(0);
    });
  });

  // BA B2: the wire carries release notes for one version only, so only that row expands — a
  // chevron on every row would promise notes nobody sent
  describe('Versions. Table. Row Expanded Empty', () => {
    test('a version the registry sent no notes for does not expand', () => {
      const wrapper = render({ changelog: { version: '5.6.1', lines: ['Something.'] } });

      expect(find(rowFor(wrapper, '5.8.0'), 'expandVersion')).toHaveLength(0);
      expect(find(rowFor(wrapper, '5.6.1'), 'expandVersion')).not.toHaveLength(0);
      expect(find(wrapper, 'noReleaseNotes')).toHaveLength(0);
    });

    test('with no changelog and nothing on offer no row expands', () => {
      expect(find(render(), 'expandVersion')).toHaveLength(0);
    });

    // State. No Changelog (27357:14155): the registry sent no changelog, and the row on offer
    // still opens on load with the grey "nothing documented" panel
    test('with no changelog the row on offer opens and says nothing was documented', () => {
      const wrapper = render({ installedVersion: '5.7.0' });
      const offered = rowFor(wrapper, '5.8.0');

      expect(find(offered, 'expandVersion')).not.toHaveLength(0);
      expect(find(offered, 'noReleaseNotes').hostNodes().text()).toBe(
        'No changes were documented for this version.',
      );
      // only that row: the others have nothing to open
      expect(find(rowFor(wrapper, '5.6.1'), 'expandVersion')).toHaveLength(0);
    });

    test('the row on offer can be closed and opened again', () => {
      const wrapper = render({ installedVersion: '5.7.0' });

      expand(wrapper, '5.8.0');
      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(0);

      expand(wrapper, '5.8.0');
      expect(find(wrapper, 'noReleaseNotes').hostNodes()).toHaveLength(1);
    });

    test('a changelog with no lines is empty too, not half-rendered', () => {
      const wrapper = render({ changelog: { version: '5.8.0', lines: [] } });

      expand(wrapper, '5.8.0');

      expect(find(wrapper, 'noReleaseNotes')).toHaveLength(1);
    });
  });

  describe('Versions. Table. With Incompatible', () => {
    const mixed = [
      { version: '5.8.0', compatible: false, requires: '>=26.2' },
      { version: '5.7.0', compatible: true },
    ];

    test('the row is marked and its action is dead', () => {
      const wrapper = render({ versions: mixed, productVersion: '26.1' });

      expect(find(rowFor(wrapper, '5.8.0'), 'incompatibleVersionMark')).toHaveLength(1);
      expect(actionOf(wrapper, '5.8.0').prop('disabled')).toBe(true);
    });

    // BA D4: an incompatible row names its reason. Which bound failed is service-api's to say
    // (`failedBound`); nothing here parses the range to work it out.
    test.each([
      [
        'lower',
        { requires: '>=26.2' },
        'Needs a newer ReportPortal release (>=26.2). This instance runs 26.1.',
      ],
      [
        'upper',
        { requires: '>=25.0, <26.0' },
        "Doesn't support this ReportPortal release yet (>=25.0, <26.0). This instance runs 26.1.",
      ],
      [
        'ceiling',
        { requires: '>=25.1, <26.0', ceiling: '<26.0', ceilingReason: 'Breaks the launch view' },
        'Capped by the marketplace operator: Breaks the launch view. This instance runs 26.1.',
      ],
      [
        'ceiling',
        { requires: '>=25.1, <26.0', ceiling: '<26.0' },
        'Capped by the marketplace operator (<26.0). This instance runs 26.1.',
      ],
    ])('a failed %s bound is named', (failedBound, fields, expected) => {
      const wrapper = render({
        versions: [{ version: '5.8.0', compatible: false, failedBound, ...fields }],
        productVersion: '26.1',
      });

      expect(tooltipOf(wrapper, '5.8.0', 'incompatibleVersionMark')).toBe(expected);
    });

    test('without a failed bound the range is quoted as service-api sent it', () => {
      const wrapper = render({ versions: mixed, productVersion: '26.1' });

      expect(tooltipOf(wrapper, '5.8.0', 'incompatibleVersionMark')).toBe(
        'Supports ReportPortal >=26.2. This instance runs 26.1.',
      );
    });

    test('a failed author bound still carries the operator cap as extra', () => {
      const wrapper = render({
        versions: [
          {
            version: '5.8.0',
            compatible: false,
            requires: '>=25.1, <26.0',
            failedBound: 'lower',
            ceiling: '<26.0',
            ceilingReason: 'Breaks the launch view',
          },
        ],
        productVersion: '25.0',
      });

      expect(tooltipOf(wrapper, '5.8.0', 'incompatibleVersionMark')).toBe(
        'Needs a newer ReportPortal release (>=25.1, <26.0). This instance runs 25.0.' +
          ' The marketplace limits the ReportPortal releases this version supports (<26.0).' +
          ' Their reason: Breaks the launch view.',
      );
    });

    test('without a release to quote the sentence stops at the reason', () => {
      const wrapper = render({ versions: mixed });

      expect(tooltipOf(wrapper, '5.8.0', 'incompatibleVersionMark')).toBe(
        'Supports ReportPortal >=26.2.',
      );
    });

    test('a capped version that still runs here carries only the cap note', () => {
      const wrapper = render({
        versions: [{ version: '5.7.0', compatible: true, ceiling: '<26.0', ceilingReason: 'X' }],
        productVersion: '25.2',
      });

      expect(find(rowFor(wrapper, '5.7.0'), 'incompatibleVersionMark')).toHaveLength(0);
      expect(tooltipOf(wrapper, '5.7.0', 'cappedVersionMark')).toBe(
        'The marketplace limits the ReportPortal releases this version supports (<26.0). Their' +
          ' reason: X.',
      );
    });

    test('an uncapped compatible version has no cap mark, and a refused one only its own', () => {
      const wrapper = render({
        versions: [
          { version: '5.7.0', compatible: true },
          { version: '5.8.0', compatible: false, requires: '<26.0', ceiling: '<26.0' },
        ],
        productVersion: '26.1',
      });

      expect(find(rowFor(wrapper, '5.7.0'), 'cappedVersionMark')).toHaveLength(0);
      expect(find(rowFor(wrapper, '5.8.0'), 'cappedVersionMark')).toHaveLength(0);
    });

    test('a refusal with nothing to quote says only that it does not run here', () => {
      const wrapper = render({
        versions: [{ version: '5.8.0', compatible: false }],
        productVersion: '26.1',
      });

      expect(tooltipOf(wrapper, '5.8.0', 'incompatibleVersionMark')).toBe(
        "This version doesn't run on the release this instance uses.",
      );
    });

    test('a version that does run is neither marked nor disabled', () => {
      const wrapper = render({ versions: mixed, productVersion: '26.1' });

      expect(find(rowFor(wrapper, '5.7.0'), 'incompatibleVersionMark')).toHaveLength(0);
      expect(actionOf(wrapper, '5.7.0').prop('disabled')).toBe(false);
    });

    // service-api serialises with NON_NULL, so an undecided verdict arrives as nothing at all —
    // and reading that as a refusal would ground every version on an older service-api
    test('a verdict that never arrived is not a refusal', () => {
      const wrapper = render({ versions: [{ version: '5.8.0' }], productVersion: '26.1' });

      expect(find(wrapper, 'incompatibleVersionMark')).toHaveLength(0);
      expect(actionOf(wrapper, '5.8.0').prop('disabled')).toBe(false);
    });
  });

  describe('Versions. Table. No Compatible Versions', () => {
    test('every row marked, every action dead, and the history still readable', () => {
      const wrapper = render({
        versions: VERSIONS.map((v) => ({ ...v, compatible: false, requires: '>=26.2' })),
        productVersion: '26.1',
      });

      expect(find(wrapper, 'incompatibleVersionMark')).toHaveLength(4);
      expect(rows(wrapper)).toHaveLength(4);
      VERSIONS.forEach(({ version }) => {
        expect(actionOf(wrapper, version).prop('disabled')).toBe(true);
      });
    });
  });

  describe('Versions. Table. With Advisory', () => {
    const advisory = {
      severity: 'critical',
      text: 'CVE-2026-1234',
      attachedAt: '2026-02-15T12:00:00Z',
    };

    // BA B1: no "fixed in" and no "upgrade to" — the registry does not say which version fixes it
    test('the row is marked and names the severity and the date, and no fix version', () => {
      const wrapper = render({
        versions: [
          { version: '5.7.0', advisory },
          { version: '5.8.0', compatible: true },
        ],
        installedVersion: '5.7.0',
      });
      const tooltip = tooltipOf(wrapper, '5.7.0', 'advisoryVersionMark');

      expect(tooltip).toBe('A critical security advisory was attached on Feb 15, 2026.');
    });

    // BA D4: red for high and critical, yellow for low and medium
    test.each([
      ['critical', 'danger'],
      ['high', 'danger'],
      ['medium', 'incompatible'],
      ['low', 'incompatible'],
    ])('a %s advisory is drawn in the %s tone', (severity, tone) => {
      const wrapper = render({
        versions: [{ version: '5.8.0', advisory: { ...advisory, severity } }],
      });

      expect(
        find(rowFor(wrapper, '5.8.0'), 'advisoryVersionMark').hostNodes().prop('data-tone'),
      ).toBe(tone);
    });

    // an advisory is a warning, not a lock: refusing to let an admin move off a vulnerable build
    // would be the worse answer
    test('the action stays alive', () => {
      const wrapper = render({
        versions: [{ version: '5.8.0', advisory }, { version: '5.7.0' }],
        installedVersion: '5.7.0',
      });

      expect(actionOf(wrapper, '5.8.0').prop('disabled')).toBe(false);
    });

    test('an advisory on one version is not on the others', () => {
      const wrapper = render({ versions: [{ version: '5.8.0', advisory }, { version: '5.7.0' }] });

      expect(find(rowFor(wrapper, '5.7.0'), 'advisoryVersionMark')).toHaveLength(0);
    });

    // one mark per row, at the most severe cause, with every cause in its tooltip
    test('a row with several causes carries one mark, in the colour of the worst', () => {
      const wrapper = render({
        versions: [
          {
            version: '5.8.0',
            blocked: true,
            advisory,
            compatible: false,
            requires: '>=26.2',
            ceiling: '<26.0',
          },
        ],
        productVersion: '26.1',
      });
      const marks = rowFor(wrapper, '5.8.0').find(VersionMark);

      expect(marks).toHaveLength(1);
      expect(marks.prop('tone')).toBe(VERSION_MARK_TONES.DANGER);
      expect(marks.prop('automationId')).toBe('blockedVersionMark');
    });

    test('the tooltip lists every cause, the most severe first', () => {
      const wrapper = render({
        versions: [
          {
            version: '5.8.0',
            advisory: { severity: 'low', attachedAt: '2026-02-15T00:00:00Z' },
            compatible: false,
            requires: '>=26.2',
          },
        ],
        productVersion: '26.1',
      });
      const tooltip = tooltipOf(wrapper, '5.8.0', 'incompatibleVersionMark');
      const causes = tooltip.split('<br />');

      expect(causes).toHaveLength(2);
      expect(causes[0]).toContain('26.2');
      expect(causes[1]).toContain('security advisory');
    });

    test('a high advisory outranks a version that does not run here', () => {
      const wrapper = render({
        versions: [{ version: '5.8.0', advisory, compatible: false, requires: '>=26.2' }],
        productVersion: '26.1',
      });
      const marks = rowFor(wrapper, '5.8.0').find(VersionMark);

      expect(marks).toHaveLength(1);
      expect(marks.prop('automationId')).toBe('advisoryVersionMark');
      expect(marks.prop('tone')).toBe(VERSION_MARK_TONES.DANGER);
    });

    test('a low advisory alone is amber', () => {
      const wrapper = render({
        versions: [{ version: '5.8.0', advisory: { ...advisory, severity: 'medium' } }],
      });

      expect(rowFor(wrapper, '5.8.0').find(VersionMark).prop('tone')).toBe(
        VERSION_MARK_TONES.INCOMPATIBLE,
      );
    });
  });

  describe('Versions. Table. Blocked Version and Plugin Removed', () => {
    test('a blocked version is marked, never offered', () => {
      const wrapper = render({
        versions: [{ version: '5.8.0', blocked: true }, { version: '5.7.0' }],
        installedVersion: '5.7.0',
      });
      const row = rowFor(wrapper, '5.8.0');

      expect(find(row, 'blockedVersionMark')).not.toHaveLength(0);
      expect(find(row, 'useVersionAction')).toHaveLength(0);
    });

    /**
     * The operator's reason is the one part of a block a reader cannot work out, so it travels to
     * the row it happened to rather than being summarised into the word "Blocked".
     */
    test('the mark carries when it was blocked and why', () => {
      const wrapper = render({
        versions: [
          {
            version: '5.8.0',
            blocked: true,
            blockedAt: '2026-02-15T12:00:00Z',
            blockReason: 'Signed with a revoked key.',
          },
        ],
      });

      const tooltip = tooltipOf(wrapper, '5.8.0', 'blockedVersionMark');
      expect(tooltip).toContain('Feb 15, 2026');
      expect(tooltip).toContain('Signed with a revoked key.');
      expect(tooltip).toContain("can't be reinstalled or downgraded to");
    });

    // the reason is free text; the sentence after it needs it ended (as the advisory alert does)
    test.each([
      ['Signed with a revoked key', 'Signed with a revoked key. It keeps running'],
      ['Signed with a revoked key.', 'Signed with a revoked key. It keeps running'],
      ['Signed with a revoked key!', 'Signed with a revoked key! It keeps running'],
      ['  Signed with a revoked key  ', ': Signed with a revoked key. It keeps running'],
    ])('a block reason %p reads %p', (blockReason, expected) => {
      const wrapper = render({
        versions: [
          { version: '5.8.0', blocked: true, blockedAt: '2026-02-15T12:00:00Z', blockReason },
        ],
      });

      expect(tooltipOf(wrapper, '5.8.0', 'blockedVersionMark')).toContain(expected);
    });

    test('a blank block reason counts as none', () => {
      const wrapper = render({
        versions: [
          { version: '5.8.0', blocked: true, blockedAt: '2026-02-15T12:00:00Z', blockReason: ' ' },
        ],
      });

      expect(tooltipOf(wrapper, '5.8.0', 'blockedVersionMark')).toBe(
        "Blocked on Feb 15, 2026. It keeps running, but can't be reinstalled or downgraded to.",
      );
    });

    test('a block with no reason recorded still says when', () => {
      const wrapper = render({
        versions: [{ version: '5.8.0', blocked: true, blockedAt: '2026-02-15T12:00:00Z' }],
      });

      expect(tooltipOf(wrapper, '5.8.0', 'blockedVersionMark')).toBe(
        "Blocked on Feb 15, 2026. It keeps running, but can't be reinstalled or downgraded to.",
      );
    });

    // a ru short date ends with its own period ("15 февр. 2026 г."), the sentence keeps one
    test('a date that ends with a period does not double the full stop', () => {
      const wrapper = mount(
        <IntlProvider locale="ru" onError={() => {}}>
          <VersionsTable
            versions={[{ version: '5.8.0', blocked: true, blockedAt: '2026-02-15T12:00:00Z' }]}
            onUseVersion={() => {}}
          />
        </IntlProvider>,
      );
      const tooltip = tooltipOf(wrapper, '5.8.0', 'blockedVersionMark');

      expect(tooltip).toMatch(/2026 г\. It keeps running/);
      expect(tooltip).not.toContain('..');
    });

    // the blocked version is still the one running: the row keeps saying so, and simply offers
    // nothing, because what happened to it is the mark's to explain
    test('the installed version being blocked does not stop the row naming it', () => {
      const wrapper = render({
        versions: [{ version: '5.7.0', blocked: true }],
        installedVersion: '5.7.0',
      });
      const row = rowFor(wrapper, '5.7.0');

      expect(find(row, 'installedVersionMarker')).toHaveLength(1);
      expect(find(row, 'useVersionAction')).toHaveLength(0);
    });

    // the registry answers 410 for every version of a removed plugin, so none is reachable
    test('a removed plugin keeps its history and offers none of it', () => {
      const wrapper = render({ removed: true, installedVersion: '5.7.0' });

      expect(rows(wrapper)).toHaveLength(4);
      expect(find(wrapper, 'useVersionAction')).toHaveLength(0);
    });

    test('a page that offers no version actions still lists the versions', () => {
      const wrapper = render({ onUseVersion: null });

      expect(rows(wrapper)).toHaveLength(4);
      expect(find(wrapper, 'useVersionAction')).toHaveLength(0);
    });

    // which version is running is a state, not an offer, so a table with nothing to offer still
    // says it — a plugin that is not in the marketplace has exactly one row and it is the current
    // one
    test('a table with nothing to offer still names the running version', () => {
      const wrapper = render({ onUseVersion: null, installedVersion: '5.7.0' });

      expect(find(rowFor(wrapper, '5.7.0'), 'installedVersionMarker')).toHaveLength(1);
      expect(find(rowFor(wrapper, '5.8.0'), 'installedVersionMarker')).toHaveLength(0);
    });

    test('a removed plugin still names the version it is running', () => {
      const wrapper = render({ removed: true, installedVersion: '5.7.0' });

      expect(find(rowFor(wrapper, '5.7.0'), 'installedVersionMarker')).toHaveLength(1);
    });

    test('while an install is in flight no other version may start one', () => {
      const wrapper = render({ installing: true, installedVersion: '5.7.0' });

      expect(actionOf(wrapper, '5.8.0').prop('disabled')).toBe(true);
      expect(actionOf(wrapper, '5.6.1').prop('disabled')).toBe(true);
    });
  });

  // service-api walks down from a newest build that does not run here to the newest one that does
  describe('Versions. Table. Offered Version Behind an Incompatible Latest', () => {
    const advisory = { severity: 'high', text: 'CVE', attachedAt: '2026-02-15T12:00:00Z' };
    const versions = [
      { version: '5.8.0', compatible: false, requires: '>=26.2' },
      { version: '5.7.5', compatible: true },
      { version: '5.7.0', advisory },
    ];
    const changelog = { version: '5.7.5', lines: ['Fixed it.'] };

    test('the advisory names no version to move to, not even the one on offer', () => {
      const wrapper = render({ versions, installedVersion: '5.7.0', changelog });
      const tooltip = tooltipOf(wrapper, '5.7.0', 'advisoryVersionMark');

      expect(tooltip).not.toContain('5.7.5');
      expect(tooltip).not.toContain('5.8.0');
    });

    test('the offered row is the one open on load', () => {
      const wrapper = render({ versions, installedVersion: '5.7.0', changelog });

      expect(find(rowFor(wrapper, '5.7.5'), 'versionReleaseNotes')).toHaveLength(1);
      expect(find(wrapper, 'versionReleaseNotes')).toHaveLength(1);
    });

    test('with nothing newer that runs here the advisory offers no upgrade', () => {
      const wrapper = render({
        versions: [
          { version: '5.8.0', compatible: false },
          { version: '5.7.0', advisory },
        ],
        installedVersion: '5.7.0',
      });

      expect(tooltipOf(wrapper, '5.7.0', 'advisoryVersionMark')).not.toContain('Upgrade to');
    });

    // ten newer builds that do not run here push the offered one below the ten-row cut
    describe('when the offered version is below the ten-row cut', () => {
      const newerRefused = Array.from({ length: 10 }, (_, i) => ({
        version: `5.${i + 3}.0`,
        compatible: false,
      }));
      const deep = [
        ...newerRefused,
        { version: '5.2.0', compatible: true },
        { version: '5.1.0', compatible: true },
        { version: '5.0.0' },
      ];
      const deepChangelog = { version: '5.2.0', lines: ['Fixed it.'] };

      test('the table reaches the offered row and shows its release notes', () => {
        const wrapper = render({
          versions: deep,
          installedVersion: '5.0.0',
          changelog: deepChangelog,
        });

        expect(rows(wrapper)).toHaveLength(11);
        expect(rows(wrapper)).toContain('5.2.0');
        expect(find(rowFor(wrapper, '5.2.0'), 'versionReleaseNotes')).toHaveLength(1);
        // only as far as the offered row: the rest still waits behind Show All
        expect(rows(wrapper)).not.toContain('5.1.0');
        expect(find(wrapper, 'showAllVersions').exists()).toBe(true);
      });

      test('an offered version inside the first ten leaves the cut where it was', () => {
        const wrapper = render({
          versions: [
            ...newerRefused.map((entry) => ({ ...entry, compatible: true })),
            ...deep.slice(10),
          ],
          installedVersion: '5.0.0',
        });

        expect(rows(wrapper)).toHaveLength(10);
      });
    });

    // service-api neither offers nor installs a version whose verdict is undecided
    test('a version with no verdict is not offered', () => {
      const wrapper = render({
        versions: [
          { version: '5.8.0', compatible: false },
          { version: '5.7.5' },
          { version: '5.7.0', advisory },
        ],
        installedVersion: '5.7.0',
      });

      expect(tooltipOf(wrapper, '5.7.0', 'advisoryVersionMark')).not.toContain('Upgrade to');
    });
  });
});
