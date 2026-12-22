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

import { runSaga } from 'redux-saga';
import { fetch } from 'common/utils';
import {
  showDefaultErrorNotification,
  showNotification,
  NOTIFICATION_TYPES,
} from 'controllers/notification';
import { notificationMessages } from 'components/main/notification/notificationList/notificationList';
import catalogue from './__fixtures__/catalogue.json';
import catalogueOffline from './__fixtures__/catalogue-offline.json';
import pluginDetail from './__fixtures__/plugin-detail.json';
import installRequest from './__fixtures__/install-request.json';
import licenceRequest from './__fixtures__/licence-request.json';
import { normalizeErrorBody } from 'common/utils/fetch';
import requestConstraints from './__fixtures__/request-constraints.json';
import {
  fetchMarketplaceCatalogueAction,
  fetchMarketplaceCatalogueStartAction,
  fetchMarketplaceCatalogueSuccessAction,
  fetchMarketplaceCatalogueErrorAction,
  installMarketplacePluginAction,
  installMarketplacePluginStartAction,
  installMarketplacePluginSuccessAction,
  installMarketplacePluginErrorAction,
  fetchMarketplacePluginDetailAction,
  fetchMarketplacePluginDetailStartAction,
  fetchMarketplacePluginDetailSuccessAction,
  fetchMarketplacePluginDetailErrorAction,
  fetchMarketplaceLicenceAction,
  fetchMarketplaceLicenceSuccessAction,
  setMarketplaceLicenceAction,
  deleteMarketplaceLicenceAction,
  marketplaceLicenceStartAction,
  marketplaceLicenceErrorAction,
} from './actionCreators';
import {
  fetchMarketplaceCatalogue,
  installMarketplacePlugin,
  watchFetchMarketplaceCatalogue,
  fetchMarketplacePluginDetail,
  watchFetchMarketplacePluginDetail,
  fetchMarketplaceLicence,
  setMarketplaceLicence,
  deleteMarketplaceLicence,
} from './sagas';
import {
  FETCH_MARKETPLACE_CATALOGUE_SUCCESS,
  FETCH_MARKETPLACE_PLUGIN_DETAIL_SUCCESS,
  MARKETPLACE_SEARCH_DEBOUNCE,
  MARKETPLACE_LICENCE_MAX_LENGTHS,
  MARKETPLACE_INSTALL_ERROR,
  MARKETPLACE_INSTALL_ERROR_MESSAGES,
} from './constants';

jest.mock('common/utils', () => ({
  ...jest.requireActual('common/utils'),
  fetch: jest.fn(),
}));

// what fetch rejects with when a proxy answers with an HTML page instead of the API (502/504)
const proxyErrorBody = (status) =>
  normalizeErrorBody({
    message: `Request failed with status code ${status}`,
    response: { status, data: '<html><body><h1>Bad Gateway</h1></body></html>' },
  });

// the bodies the routes really answer with; the saga is transport and passes them through whole
const onlinePayload = catalogue;
const offlinePayload = catalogueOffline;

// the body of the request the saga made, so a field name can be compared against the shape
// service-api publishes rather than against a literal written on this side
const sentBody = () => fetch.mock.calls[0][1].data;

// the four values the published constraints say every mandatory string field refuses
const REFUSED_VALUES = [undefined, null, '', '   '];

// a notification action carries a timestamped uid, so it is compared by what it says
const notifications = (dispatched) =>
  dispatched
    .filter((action) => action.type === 'showNotification')
    .map(({ payload }) => ({ messageId: payload.messageId, type: payload.type }));

// a saga that throws must fail the test with its own error, not quietly shorten the
// dispatched list; onError replaces redux-saga's logger so the rejection is what surfaces
const run = (saga, action, state = {}) => {
  const dispatched = [];
  return runSaga(
    { dispatch: (a) => dispatched.push(a), getState: () => state, onError: () => {} },
    saga,
    action,
  ).done.then(() => dispatched);
};

// the watcher has to be driven through a store interface, since what is under test is which
// take helper it uses, not what one run of the worker does
const runWatcher = (watcher, state = {}) => {
  const dispatched = [];
  const listeners = [];
  const dispatch = (action) => {
    dispatched.push(action);
    listeners.forEach((listener) => listener(action));
  };

  runSaga(
    {
      subscribe: (listener) => {
        listeners.push(listener);
        return () => {};
      },
      dispatch,
      getState: () => state,
      onError: () => {},
    },
    watcher,
  );

  return { dispatched, dispatch };
};

// captured before any test can install fake timers, so a leak is detectable by identity
const NATIVE_SET_TIMEOUT = setTimeout;

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

const deferred = () => {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });

  return { promise, resolve };
};

describe('controllers/plugins/sagas marketplace', () => {
  beforeEach(() => {
    // mockReset, not mockClear: a one-shot response queued by a test must not leak into the next
    fetch.mockReset();
  });

  // a test that installs fake timers cannot be trusted to take them down again: a failing
  // assertion returns first, and every test after it then runs with time stopped
  afterEach(() => {
    jest.useRealTimers();
  });

  describe('fetchMarketplaceCatalogue', () => {
    test('requests the catalogue and dispatches the payload on success', async () => {
      fetch.mockResolvedValue(onlinePayload);

      const dispatched = await run(fetchMarketplaceCatalogue, fetchMarketplaceCatalogueAction());

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins');
      expect(dispatched).toEqual([
        fetchMarketplaceCatalogueStartAction(),
        fetchMarketplaceCatalogueSuccessAction(onlinePayload),
      ]);
    });

    test('passes the query and the category to the endpoint', async () => {
      fetch.mockResolvedValue(onlinePayload);

      await run(
        fetchMarketplaceCatalogue,
        fetchMarketplaceCatalogueAction({ q: 'ji ra', category: 'BTS' }),
      );

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins?q=ji%20ra&category=BTS');
    });

    test('omits empty filters from the request', async () => {
      fetch.mockResolvedValue(onlinePayload);

      await run(
        fetchMarketplaceCatalogue,
        fetchMarketplaceCatalogueAction({ q: '', category: '' }),
      );

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins');
    });

    test('hands the filter to the store, which a later refetch reads back', async () => {
      fetch.mockResolvedValue(onlinePayload);

      const dispatched = await run(
        fetchMarketplaceCatalogue,
        fetchMarketplaceCatalogueAction({ q: 'ji ra', category: 'BTS' }),
      );

      expect(dispatched[0]).toEqual(
        fetchMarketplaceCatalogueStartAction({ q: 'ji ra', category: 'BTS' }),
      );
    });

    test('an OFFLINE payload is a success, not an error', async () => {
      fetch.mockResolvedValue(offlinePayload);

      const dispatched = await run(fetchMarketplaceCatalogue, fetchMarketplaceCatalogueAction());

      expect(dispatched).toEqual([
        fetchMarketplaceCatalogueStartAction(),
        fetchMarketplaceCatalogueSuccessAction(offlinePayload),
      ]);
    });

    test('a transport failure dispatches the error action', async () => {
      fetch.mockRejectedValue(new Error('Network Error'));

      const dispatched = await run(fetchMarketplaceCatalogue, fetchMarketplaceCatalogueAction());

      expect(dispatched[0]).toEqual(fetchMarketplaceCatalogueStartAction());
      expect(dispatched).toContainEqual(fetchMarketplaceCatalogueErrorAction('Network Error'));
    });

    test('a debounced request does not leave on the keystroke that asked for it', async () => {
      jest.useFakeTimers();
      fetch.mockResolvedValue(onlinePayload);
      const done = run(
        fetchMarketplaceCatalogue,
        fetchMarketplaceCatalogueAction({ q: 'j', debounced: true }),
      );

      await Promise.resolve();
      expect(fetch).not.toHaveBeenCalled();

      jest.advanceTimersByTime(MARKETPLACE_SEARCH_DEBOUNCE);
      const dispatched = await done;

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins?q=j');
      // nothing is announced to the store until the request actually leaves
      expect(dispatched[0]).toEqual(fetchMarketplaceCatalogueStartAction({ q: 'j' }));
    });

    // the debounce test installs fake timers; a failing assertion above returns before any
    // in-test restore, so the restore has to be an afterEach or the whole file below runs faked
    test('the debounce test leaves real timers behind', () => {
      expect(setTimeout).toBe(NATIVE_SET_TIMEOUT);
    });

    test('an undebounced request leaves immediately', async () => {
      fetch.mockResolvedValue(onlinePayload);

      await run(fetchMarketplaceCatalogue, fetchMarketplaceCatalogueAction({ q: 'j' }));

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins?q=j');
    });

    // a failed catalogue must never be as quiet as an empty one
    test('a transport failure is reported, like every other failed request here', async () => {
      const error = new Error('Network Error');
      fetch.mockRejectedValue(error);

      const dispatched = await run(fetchMarketplaceCatalogue, fetchMarketplaceCatalogueAction());

      expect(dispatched).toContainEqual(showDefaultErrorNotification(error));
    });

    test('a slow response cannot overwrite a newer one', async () => {
      const slow = deferred();
      const fast = deferred();
      fetch.mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise);
      const { dispatched, dispatch } = runWatcher(watchFetchMarketplaceCatalogue);

      dispatch(fetchMarketplaceCatalogueAction({ q: 'ji' }));
      await settle();
      dispatch(fetchMarketplaceCatalogueAction({ q: 'jira' }));
      await settle();

      fast.resolve(onlinePayload);
      await settle();
      slow.resolve(offlinePayload);
      await settle();

      expect(dispatched.filter(({ type }) => type === FETCH_MARKETPLACE_CATALOGUE_SUCCESS)).toEqual(
        [fetchMarketplaceCatalogueSuccessAction(onlinePayload)],
      );
    });
  });

  describe('installMarketplacePlugin', () => {
    const installConstraints = requestConstraints['install-request.json'].fields;

    test('posts the requested version, which the endpoint requires', async () => {
      fetch.mockResolvedValue({});

      await run(installMarketplacePlugin, installMarketplacePluginAction('slack', '1.2.0'));

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins/slack/install', {
        method: 'post',
        data: { ...installRequest, version: '1.2.0' },
      });
    });

    // the names are taken from the body service-api publishes as accepted, not from a literal
    // agreed on here: a field this side invents is a 400 nobody sees until it is deployed
    test('posts exactly the field names the endpoint accepts', async () => {
      fetch.mockResolvedValue({});

      await run(installMarketplacePlugin, installMarketplacePluginAction('slack', '1.2.0'));

      expect(Object.keys(sentBody())).toEqual(Object.keys(installRequest));
    });

    // install, update and rollback are the same request, differing only by version
    test('posts the older version asked for on a rollback', async () => {
      fetch.mockResolvedValue({});

      await run(installMarketplacePlugin, installMarketplacePluginAction('slack', '0.9.0'));

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins/slack/install', {
        method: 'post',
        data: { ...installRequest, version: '0.9.0' },
      });
    });

    test('the published constraint on version is that it is required and never blank', () => {
      expect(installConstraints.version).toMatchObject({
        mandatory: true,
        refusesEmpty: true,
        refusesBlank: true,
      });
    });

    // a row whose version the registry never stated is a body service-api refuses with a 400
    // before the handler runs, so it never leaves: the round trip could only come back as an
    // unexplained failure on a plugin that was never going to be installed
    test.each(REFUSED_VALUES)('a version of %p is never posted', async (version) => {
      fetch.mockResolvedValue({});

      await run(installMarketplacePlugin, installMarketplacePluginAction('slack', version));

      expect(fetch).not.toHaveBeenCalled();
    });

    test('a version the endpoint would refuse is reported instead of sent', async () => {
      fetch.mockResolvedValue({});

      const dispatched = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '   '),
      );

      expect(notifications(dispatched)).toEqual([
        { messageId: 'marketplaceInstallVersionUnknown', type: NOTIFICATION_TYPES.ERROR },
      ]);
      // nothing else happened: the row never entered the installing state it could not leave
      expect(dispatched).toHaveLength(1);
    });

    test('refetches the catalogue on success', async () => {
      fetch.mockResolvedValue({});

      const dispatched = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
      );

      // showNotification stamps a uid off the clock, so the action cannot be compared whole:
      // two calls a millisecond apart are unequal. The order and the rest of the payload are
      // what this test is about.
      expect(dispatched.map((action) => action.type)).toEqual([
        'installMarketplacePluginStart',
        'installMarketplacePluginSuccess',
        'showNotification',
        'fetchMarketplaceCatalogue',
        'fetchPlugins',
      ]);
      expect(dispatched[0]).toEqual(installMarketplacePluginStartAction('slack'));
      expect(dispatched[1]).toEqual(installMarketplacePluginSuccessAction('slack'));
      expect(dispatched[3]).toEqual(fetchMarketplaceCatalogueAction({ q: null, category: null }));
    });

    // the installed rows read the local version beside the catalogue's verdict on it, so the
    // local list has to move with the catalogue or the two describe different versions
    test('refetches the local installed list on success, and not on failure', async () => {
      fetch.mockResolvedValueOnce({});
      const ok = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
      );

      fetch.mockRejectedValueOnce(new Error('boom'));
      const failed = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
      );

      expect(ok.some((action) => action.type === 'fetchPlugins')).toBe(true);
      expect(failed.some((action) => action.type === 'fetchPlugins')).toBe(false);
    });

    test('says so, naming the version that is now active', async () => {
      // The row leaves Available and reappears under Installed; without a word the page just
      // reshuffles, and whether it worked is the one thing that reshuffle does not say. The
      // version is in the message because install, update and rollback are the same request.
      fetch.mockResolvedValue({});

      const dispatched = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
      );

      const notification = dispatched.find((action) => action.type === 'showNotification');

      expect(notification).toBeDefined();
      expect(notification.payload).toMatchObject({
        type: NOTIFICATION_TYPES.SUCCESS,
        messageId: 'marketplacePluginInstalled',
        values: { version: '1.2.0' },
      });
    });

    test('a failed install is not announced as a success', async () => {
      fetch.mockRejectedValue(new Error('Bad Gateway'));

      const dispatched = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
      );

      expect(
        dispatched.some((action) => action?.payload?.messageId === 'marketplacePluginInstalled'),
      ).toBe(false);
    });

    test('the refetch keeps the filter the catalogue was last loaded with', async () => {
      fetch.mockResolvedValue({});

      const dispatched = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
        { plugins: { marketplace: { query: { q: 'ji ra', category: 'BTS' }, installing: [] } } },
      );

      expect(dispatched).toContainEqual(
        fetchMarketplaceCatalogueAction({ q: 'ji ra', category: 'BTS' }),
      );
    });

    test('a failed install is reported and does not refetch', async () => {
      fetch.mockRejectedValue(new Error('Forbidden'));

      const dispatched = await run(
        installMarketplacePlugin,
        installMarketplacePluginAction('slack', '1.2.0'),
      );

      expect(dispatched).toEqual([
        installMarketplacePluginStartAction('slack'),
        // the version travels into the failure: Install. Failed. Version Blocked names the build
        // the marketplace refused, and after the request nothing else remembers which was asked for
        installMarketplacePluginErrorAction('slack', 'Forbidden', undefined, '1.2.0'),
        showDefaultErrorNotification(new Error('Forbidden')),
      ]);
    });

    // service-api answers a failed install with its own error body, and the code in it is the one
    // thing that separates a rejected licence from a blocked version from a registry nobody can
    // reach. Told as a single toast, all of them leave the operator with the same nothing.
    describe('a failure the registry named', () => {
      const failures = [
        [MARKETPLACE_INSTALL_ERROR.LICENCE_REJECTED, 'marketplaceInstallLicenceRejected'],
        [MARKETPLACE_INSTALL_ERROR.VERSION_BLOCKED, 'marketplaceInstallVersionBlocked'],
        [MARKETPLACE_INSTALL_ERROR.PLUGIN_REMOVED, 'marketplaceInstallPluginRemoved'],
        [MARKETPLACE_INSTALL_ERROR.REGISTRY_UNREACHABLE, 'marketplaceInstallRegistryUnreachable'],
        [MARKETPLACE_INSTALL_ERROR.DOWNLOAD_FAILED, 'marketplaceInstallDownloadFailed'],
        [MARKETPLACE_INSTALL_ERROR.PLUGIN_INCOMPATIBLE, 'marketplaceInstallIncompatible'],
        [MARKETPLACE_INSTALL_ERROR.COMPATIBILITY_UNKNOWN, 'marketplaceInstallCompatibilityUnknown'],
      ];

      const failWith = (errorCode) => {
        fetch.mockRejectedValue({ errorCode, message: 'Registry said so' });

        return run(installMarketplacePlugin, installMarketplacePluginAction('slack', '1.2.0'));
      };

      test.each(failures)('%i is told as itself', async (errorCode, messageId) => {
        const dispatched = await failWith(errorCode);

        expect(notifications(dispatched)).toEqual([{ messageId, type: NOTIFICATION_TYPES.ERROR }]);
        // and only as itself: the raw server string is not thrown on screen beside it
        expect(dispatched.map((action) => action.type)).not.toContain(
          'showDefaultErrorNotification',
        );
      });

      // the whole point of reading the code is that these do not all read alike
      // against the shipped map, not against this file's own table: asserting the table is unique
      // proves only that the table was typed carefully
      test('no two of them are told the same way', () => {
        const told = Object.values(MARKETPLACE_INSTALL_ERROR_MESSAGES);

        expect(new Set(told).size).toBe(told.length);
      });

      test('every code this UI claims to know names a descriptor that exists', () => {
        Object.values(MARKETPLACE_INSTALL_ERROR_MESSAGES).forEach((messageId) => {
          expect(notificationMessages).toHaveProperty(messageId);
        });
      });

      test('every classified code is covered by a case above', () => {
        expect(failures.map(([code]) => code).sort()).toEqual(
          Object.keys(MARKETPLACE_INSTALL_ERROR_MESSAGES).map(Number).sort(),
        );
      });

      test('the row still leaves the installing state', async () => {
        const dispatched = await failWith(MARKETPLACE_INSTALL_ERROR.VERSION_BLOCKED);

        // the code travels into the store beside the message: the plugin page tells the four
        // named failures apart by it, and prose is not something to match on. The version goes
        // with it, because the blocked case is the one that has to name what was refused.
        expect(dispatched).toContainEqual(
          installMarketplacePluginErrorAction(
            'slack',
            'Registry said so',
            MARKETPLACE_INSTALL_ERROR.VERSION_BLOCKED,
            '1.2.0',
          ),
        );
      });
    });

    describe('a failure the registry did not name', () => {
      // an unrecognised failure is never dressed as one of the states above; the operator is
      // still told what the server said, which is all anyone has to go on
      test.each([
        ['a code this UI has never heard of', { errorCode: 40099, message: 'Something else' }],
        ['a body carrying no code at all', { message: 'Something else' }],
      ])('%s keeps the generic notification', async (_, error) => {
        fetch.mockRejectedValue(error);

        const dispatched = await run(
          installMarketplacePlugin,
          installMarketplacePluginAction('slack', '1.2.0'),
        );

        expect(dispatched).toContainEqual(showDefaultErrorNotification(error));
        expect(notifications(dispatched)).toEqual([]);
      });
    });
  });

  describe('fetchMarketplacePluginDetail', () => {
    const detailPayload = pluginDetail;

    test('asks the registry id endpoint, not the catalogue one', async () => {
      fetch.mockResolvedValue(detailPayload);

      await run(
        fetchMarketplacePluginDetail,
        fetchMarketplacePluginDetailAction('plugin-bts-jira'),
      );

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins/plugin-bts-jira');
    });

    test('announces the request before it leaves and hands the payload to the store', async () => {
      fetch.mockResolvedValue(detailPayload);

      const dispatched = await run(
        fetchMarketplacePluginDetail,
        fetchMarketplacePluginDetailAction('plugin-bts-jira'),
      );

      expect(dispatched).toEqual([
        fetchMarketplacePluginDetailStartAction('plugin-bts-jira'),
        fetchMarketplacePluginDetailSuccessAction(detailPayload),
      ]);
    });

    test('a failed detail request is reported, like every other failed request here', async () => {
      fetch.mockRejectedValue(new Error('Bad Gateway'));

      const dispatched = await run(
        fetchMarketplacePluginDetail,
        fetchMarketplacePluginDetailAction('plugin-bts-jira'),
      );

      expect(dispatched).toContainEqual(fetchMarketplacePluginDetailErrorAction('Bad Gateway'));
      expect(dispatched).toContainEqual(showDefaultErrorNotification(new Error('Bad Gateway')));
    });

    // opening a second plugin while the first is still in flight must not paint the first
    test('a slow response cannot land on top of a newer one', async () => {
      const slow = deferred();
      const fast = deferred();
      fetch.mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise);

      const { dispatched, dispatch } = runWatcher(watchFetchMarketplacePluginDetail);
      dispatch(fetchMarketplacePluginDetailAction('plugin-bts-jira'));
      dispatch(fetchMarketplacePluginDetailAction('plugin-notify-slack'));

      fast.resolve({ ...detailPayload, plugin: { id: 'plugin-notify-slack' } });
      await settle();
      slow.resolve(detailPayload);
      await settle();

      const landed = dispatched.filter(
        (action) => action.type === FETCH_MARKETPLACE_PLUGIN_DETAIL_SUCCESS,
      );
      expect(landed).toHaveLength(1);
      expect(landed[0].payload.plugin.id).toBe('plugin-notify-slack');
    });
  });

  describe('marketplace licence', () => {
    test('stores only what the endpoint answers', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      const dispatched = await run(fetchMarketplaceLicence, fetchMarketplaceLicenceAction());

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins/licence');
      expect(dispatched).toContainEqual(
        fetchMarketplaceLicenceSuccessAction({ configured: true, customerId: 'acme' }),
      );
    });

    const licenceConstraints = requestConstraints['licence-request.json'].fields;

    test('submits the credentials with PUT', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId: 'acme', privateKey: 'c2VjcmV0' }),
      );

      expect(fetch).toHaveBeenCalledWith('../api/v1/plugins/licence', {
        method: 'put',
        data: { ...licenceRequest, customerId: 'acme', privateKey: 'c2VjcmV0' },
      });
    });

    test('puts exactly the field names the endpoint accepts', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId: 'acme', privateKey: 'c2VjcmV0' }),
      );

      expect(Object.keys(sentBody())).toEqual(Object.keys(licenceRequest));
    });

    test('the published constraints are that both halves are required and bounded', () => {
      expect(licenceConstraints).toEqual({
        customerId: {
          mandatory: true,
          refusesEmpty: true,
          refusesBlank: true,
          maxLength: MARKETPLACE_LICENCE_MAX_LENGTHS.customerId,
          refusesLonger: true,
        },
        privateKey: {
          mandatory: true,
          refusesEmpty: true,
          refusesBlank: true,
          maxLength: MARKETPLACE_LICENCE_MAX_LENGTHS.privateKey,
          refusesLonger: true,
        },
      });
    });

    // both halves are @NotBlank there, so a half-filled body is a 400 raised before the handler
    // runs — nothing is stored, and the operator learns only that something failed
    test.each(REFUSED_VALUES)('a customer id of %p is never sent', async (customerId) => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId, privateKey: 'k' }),
      );

      expect(fetch).not.toHaveBeenCalled();
    });

    test.each(REFUSED_VALUES)('a licence key of %p is never sent', async (privateKey) => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId: 'acme', privateKey }),
      );

      expect(fetch).not.toHaveBeenCalled();
    });

    test('a value longer than the endpoint accepts is never sent', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({
          customerId: 'a'.repeat(MARKETPLACE_LICENCE_MAX_LENGTHS.customerId + 1),
          privateKey: 'c2VjcmV0',
        }),
      );

      expect(fetch).not.toHaveBeenCalled();
    });

    test('a value exactly as long as the endpoint accepts is sent', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });
      const customerId = 'a'.repeat(MARKETPLACE_LICENCE_MAX_LENGTHS.customerId);

      await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId, privateKey: 'c2VjcmV0' }),
      );

      expect(sentBody()).toEqual({ ...licenceRequest, customerId, privateKey: 'c2VjcmV0' });
    });

    test('credentials the endpoint would refuse are reported instead of sent', async () => {
      const dispatched = await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId: '   ', privateKey: 'c2VjcmV0' }),
      );

      expect(notifications(dispatched)).toEqual([
        { messageId: 'marketplaceLicenceRefused', type: NOTIFICATION_TYPES.ERROR },
      ]);
      // and the form is never left waiting on a request that was not made
      expect(dispatched).toHaveLength(1);
    });

    test('never puts the key into anything the store keeps', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      const dispatched = await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId: 'acme', privateKey: 'c2VjcmV0' }),
      );

      expect(JSON.stringify(dispatched)).not.toContain('c2VjcmV0');
    });

    const ADD_DIALOG_OPEN = { modal: { activeModal: { id: 'addLicenceModal' } } };
    const KEY_REJECTED = {
      errorCode: 40016,
      status: 400,
      message:
        "Error in handled Request. Please, check specified parameters: 'the licence private key is not base64'",
    };
    // a notification is compared by what it says, the raw message included
    const toasts = (dispatched) =>
      dispatched
        .filter((action) => action.type === 'showNotification')
        .map(({ payload }) => ({
          messageId: payload.messageId,
          message: payload.message,
          type: payload.type,
        }));

    describe('saving', () => {
      const save = (state = ADD_DIALOG_OPEN) =>
        run(
          setMarketplaceLicence,
          setMarketplaceLicenceAction({ customerId: 'acme', privateKey: 'c2VjcmV0' }),
          state,
        );

      test('a stored licence closes the dialog and is confirmed by one toast', async () => {
        fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

        const dispatched = await save();

        expect(dispatched).toContainEqual({ type: 'hideModal' });
        expect(notifications(dispatched)).toEqual([
          { messageId: 'updateMarketplaceLicenceSuccess', type: NOTIFICATION_TYPES.SUCCESS },
        ]);
      });

      test('the toast says the key is checked at the first install', () => {
        expect(notificationMessages.updateMarketplaceLicenceSuccess.defaultMessage).toBe(
          'License has been successfully added. You can now install premium plugins — the license is checked the first time you do.',
        );
      });

      test('a dialog the admin already closed is not closed again', async () => {
        fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

        const dispatched = await save({});

        expect(dispatched).not.toContainEqual({ type: 'hideModal' });
      });

      // BA 2026-12-11: a toast rather than a line under the key field, and the dialog stays open
      test('a refused key keeps the dialog open and is told in a toast in the server words', async () => {
        fetch.mockRejectedValue(KEY_REJECTED);

        const dispatched = await save();

        expect(dispatched).toContainEqual(marketplaceLicenceErrorAction(KEY_REJECTED.message));
        expect(dispatched).not.toContainEqual({ type: 'hideModal' });
        expect(toasts(dispatched)).toEqual([
          { messageId: '', message: KEY_REJECTED.message, type: NOTIFICATION_TYPES.ERROR },
        ]);
        expect(dispatched).not.toContainEqual(
          fetchMarketplaceLicenceSuccessAction({ configured: true, customerId: 'acme' }),
        );
      });

      test('a failure the server explained is told in its words', async () => {
        fetch.mockRejectedValue({ status: 403, message: 'You do not have enough permissions.' });

        const dispatched = await save();

        expect(toasts(dispatched)).toEqual([
          {
            messageId: '',
            message: 'You do not have enough permissions.',
            type: NOTIFICATION_TYPES.ERROR,
          },
        ]);
        expect(dispatched).not.toContainEqual({ type: 'hideModal' });
      });

      // the transport's own message ("Request failed with status code 503") is not the server's
      test("a failure with no message of the server's own is told in ours", async () => {
        fetch.mockRejectedValue(new Error('Request failed with status code 503'));

        const dispatched = await save();

        expect(dispatched).toContainEqual(
          marketplaceLicenceErrorAction('Request failed with status code 503'),
        );
        expect(toasts(dispatched)).toEqual([
          {
            messageId: 'updateMarketplaceLicenceFailed',
            message: '',
            type: NOTIFICATION_TYPES.ERROR,
          },
        ]);
        expect(notificationMessages.updateMarketplaceLicenceFailed.defaultMessage).toBe(
          'License could not be saved. Please try again.',
        );
        expect(dispatched).not.toContainEqual({ type: 'hideModal' });
      });

      test.each([502, 504])(
        'a %i page of a proxy is told in our words, not in the transport ones',
        async (status) => {
          fetch.mockRejectedValue(proxyErrorBody(status));

          const dispatched = await save();

          expect(toasts(dispatched)).toEqual([
            {
              messageId: 'updateMarketplaceLicenceFailed',
              message: '',
              type: NOTIFICATION_TYPES.ERROR,
            },
          ]);
          expect(dispatched).not.toContainEqual({ type: 'hideModal' });
        },
      );

      test('a request cancelled on purpose is not reported', async () => {
        fetch.mockRejectedValue(new Error('REQUEST_CANCELED'));

        const dispatched = await save();

        expect(notifications(dispatched)).toEqual([]);
      });
    });

    describe('removing', () => {
      test('DELETEs, stores the answer and confirms it', async () => {
        fetch.mockResolvedValue({ configured: false, customerId: null });

        const dispatched = await run(deleteMarketplaceLicence, deleteMarketplaceLicenceAction());

        expect(fetch).toHaveBeenCalledWith('../api/v1/plugins/licence', { method: 'delete' });
        expect(dispatched).toContainEqual(
          fetchMarketplaceLicenceSuccessAction({ configured: false, customerId: null }),
        );
        expect(notifications(dispatched)).toEqual([
          { messageId: 'removeMarketplaceLicenceSuccess', type: NOTIFICATION_TYPES.SUCCESS },
        ]);
        expect(notificationMessages.removeMarketplaceLicenceSuccess.defaultMessage).toBe(
          'License has been successfully removed.',
        );
      });

      test('a failure the server explained is told in its words', async () => {
        fetch.mockRejectedValue({ status: 403, message: 'You do not have enough permissions.' });

        const dispatched = await run(deleteMarketplaceLicence, deleteMarketplaceLicenceAction());

        expect(toasts(dispatched)).toEqual([
          {
            messageId: '',
            message: 'You do not have enough permissions.',
            type: NOTIFICATION_TYPES.ERROR,
          },
        ]);
      });

      // the transport's own message ("Request failed with status code 503") is not the server's
      test("a failure with no message of the server's own is told in ours", async () => {
        fetch.mockRejectedValue(new Error('Request failed with status code 503'));

        const dispatched = await run(deleteMarketplaceLicence, deleteMarketplaceLicenceAction());

        expect(toasts(dispatched)).toEqual([
          {
            messageId: 'removeMarketplaceLicenceFailed',
            message: '',
            type: NOTIFICATION_TYPES.ERROR,
          },
        ]);
        expect(notificationMessages.removeMarketplaceLicenceFailed.defaultMessage).toBe(
          'License could not be removed. Please try again.',
        );
      });

      test.each([502, 504])(
        'a %i page of a proxy is told in our words, not in the transport ones',
        async (status) => {
          fetch.mockRejectedValue(proxyErrorBody(status));

          const dispatched = await run(deleteMarketplaceLicence, deleteMarketplaceLicenceAction());

          expect(toasts(dispatched)).toEqual([
            {
              messageId: 'removeMarketplaceLicenceFailed',
              message: '',
              type: NOTIFICATION_TYPES.ERROR,
            },
          ]);
        },
      );

      test('a request cancelled on purpose is not reported', async () => {
        fetch.mockRejectedValue(new Error('REQUEST_CANCELED'));

        const dispatched = await run(deleteMarketplaceLicence, deleteMarketplaceLicenceAction());

        expect(notifications(dispatched)).toEqual([]);
      });
    });

    test('a submit announces itself so the form can be held while it is in flight', async () => {
      fetch.mockResolvedValue({ configured: true, customerId: 'acme' });

      const dispatched = await run(
        setMarketplaceLicence,
        setMarketplaceLicenceAction({ customerId: 'acme', privateKey: 'c2VjcmV0' }),
      );

      expect(dispatched[0]).toEqual(marketplaceLicenceStartAction());
    });
  });
});
