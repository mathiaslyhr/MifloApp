/**
 * Miflo — social party games for friends in the same room.
 *
 * The app shell: a native-stack root (see `src/core/navigation`) whose home
 * route is the front page. The game engine, football data and Supabase backend
 * live under `src/` and are wired into screens as they're built.
 *
 * @format
 */
import React, {useEffect, useState} from 'react';
import {Alert, StatusBar, StyleSheet} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import type {LinkingOptions} from '@react-navigation/native';
import {RootNavigator} from './src/core/navigation';
import type {RootStackParamList} from './src/core/navigation';
import {navigationRef} from './src/core/navigation/navigationRef';
import {
  initFootballDataSync,
  maybeApplyPending,
} from './src/data/football/remote/datasetSync';
import {BootSplash, ErrorBoundary, ToastHost, initReduceMotion} from './src/core/ui';
import {loadAppearance, useScheme} from './src/theme';
import {UpdateGate} from './src/core/version';
import {ensureSession} from './src/core/supabase/client';
// Side-effect: initialize i18next (device language) before any screen renders.
import {loadStoredLanguage} from './src/core/i18n';
import {loadHapticsPreference} from './src/core/settings/preferences';
import {syncNudges} from './src/core/notifications/scoutReminder';
import {startHabitTracking} from './src/core/notifications/habit';
import {
  flushPendingNavigation,
  initPushInviteListeners,
  syncPushToken,
} from './src/core/notifications/pushInvites';
import {flushOutbox} from './src/core/social/outbox';
import {reconcileStaleDailyProgress} from './src/core/daily/reconcile';
import {dateKeyFor} from './src/games/scout/dailySeed';
import {startPresenceHeartbeat} from './src/core/social/presence';
import {startNotificationsRefresh} from './src/core/notifications/notificationsStore';
import {startRequestsRefresh} from './src/core/social/requestsStore';
import {startTransferWatch} from './src/core/transfer/transferStore';
import {TransferApprovalModal} from './src/core/transfer/TransferApprovalModal';
import {Sentry, isSentryEnabled} from './src/core/observability/sentry';

/**
 * Deep links into the app. Only the party join and friend-code links are
 * routable from outside (https://miflo.dk/join/CODE and /add/CODE via
 * Associated Domains, miflo://… as the custom-scheme fallback) — everything
 * else stays app-internal. The hosts here must stay in step with the
 * associated-domains list in Miflo.entitlements.
 */
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['https://miflo.dk', 'https://www.miflo.dk', 'miflo://'],
  // The front page lies under a link, so the arrow back leads somewhere.
  config: {initialRouteName: 'Tabs', screens: {Join: 'join/:code', Tabs: 'add/:addCode'}},
};

function App(): React.JSX.Element {
  // Sign in anonymously up front so rooms feel instant; non-fatal and a no-op
  // when the backend isn't configured.
  useEffect(() => {
    ensureSession().catch(() => {});
    // Apply saved language override + haptics preference (device language and
    // haptics-on are the synchronous defaults until these resolve).
    loadStoredLanguage().catch(() => {});
    loadHapticsPreference().catch(() => {});
    // Cache the OS Reduce Motion flag once, up front, so components can read it
    // synchronously on their first frame instead of animating and then finding
    // out. Also keeps us to one native query for the whole app.
    initReduceMotion();
    // Learn when this user is actually free (recorded now and on every
    // foreground), then re-anchor the daily nudges to it. The callback is what
    // schedules: it runs after the session is recorded, so the very first
    // launch already pings at the right time rather than a day later, and a
    // foreground re-anchors across a midnight rollover or a timezone change.
    startHabitTracking(() => {
      syncNudges().catch(() => {});
    });
    // OTA game content: apply the cached pack, then poll for a newer one on
    // launch + every foreground. Fails silently — bundled data always works.
    initFootballDataSync().catch(() => {});
    // A daily left unfinished when the calendar rolled over has no history
    // entry and would vanish from the archive; promote it to a failed result
    // (own log + friends' wire) before flushing, so it goes out in this flush.
    // Daily results finished offline (flight mode) also wait in the social
    // outbox; retry publishing them on every launch. No-op pre-opt-in.
    reconcileStaleDailyProgress(dateKeyFor(new Date()))
      .catch(() => {})
      .finally(() => flushOutbox().catch(() => {}));
    // Friends presence: beat "I'm here" while foregrounded (green dot / last
    // active on friends' tabs). Also a no-op before opting into Friends.
    startPresenceHeartbeat();
    // Remote pushes: re-upload the APNs token when permission was already
    // granted (never prompts) and listen for push taps (party invite → Join,
    // friend request/accept → Friends tab).
    syncPushToken();
    // Friend requests: load them now and on every foreground, so the Friends
    // tab badge is honest even if the push was dismissed. No-op pre-opt-in.
    startRequestsRefresh();
    // The bell's other half: invites that arrived while we slept.
    startNotificationsRefresh();
    // Move-to-a-new-phone: watch for an incoming request to hand this profile
    // over (the global approval modal below pops when one arrives). No-op before
    // a profile exists, like the other social watchers.
    startTransferWatch();
    return initPushInviteListeners();
  }, []);

  // Surface uncaught JS errors (event handlers, effects, async) that an error
  // boundary can't catch. In dev, Alert the stack so it's visible instead of the
  // app silently closing; in Release, report to Sentry (when enabled) and stay
  // out of the user's way.
  useEffect(() => {
    const util = (globalThis as {ErrorUtils?: any}).ErrorUtils;
    if (!util?.setGlobalHandler) {
      return;
    }
    util.setGlobalHandler((error: any, isFatal?: boolean) => {
      if (__DEV__) {
        const top = String(error?.stack ?? '').split('\n').slice(0, 8).join('\n');
        Alert.alert(
          `JS error${isFatal ? ' (fatal)' : ''}`,
          `${String(error?.message ?? error)}\n\n${top}`,
        );
        return;
      }
      if (isSentryEnabled) {
        Sentry.captureException(error, {level: isFatal ? 'fatal' : 'error'});
      }
    });
  }, []);

  return (
    <ErrorBoundary>
      {/* Root for react-native-gesture-handler. */}
      <GestureHandlerRootView style={styles.root}>
        <SafeAreaProvider>
          <AppBody />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}

/**
 * Waits for the saved dark or light choice, so the app never flashes the wrong
 * one, then shows the navigator with what floats on top of it.
 */
function AppBody(): React.JSX.Element | null {
  const scheme = useScheme();
  const [ready, setReady] = useState(false);
  // The pages wait for the logo, so nothing makes the drawing stutter.
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    loadAppearance().finally(() => setReady(true));
  }, []);

  if (!ready) {
    return null;
  }
  return (
    <>
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} />
      {drawn ? (
        <UpdateGate>
          {/* navigationRef + onStateChange let the OTA content sync apply a
              downloaded pack the moment the user leaves a game screen. */}
          <NavigationContainer
            ref={navigationRef}
            linking={linking}
            onReady={flushPendingNavigation}
            onStateChange={maybeApplyPending}>
            <RootNavigator />
          </NavigationContainer>
        </UpdateGate>
      ) : null}
      <BootSplash onDrawn={() => setDrawn(true)} />
      <ToastHost />
      {/* Old-phone approval prompt for a profile move: global, so it pops
          wherever the owner is when their new phone asks. */}
      <TransferApprovalModal />
    </>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
});

export default App;
