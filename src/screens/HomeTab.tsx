import React, {useMemo, useState} from 'react';
import {StyleSheet} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Bell} from 'lucide-react-native';
import {Arrive, Button, Card, Header, IconButton, Screen, Segments, TAB_BAR_SPACE, Text} from '../core/ui';
import {useAppNavigation} from '../core/navigation/types';
import {mergeFeed, unreadCount, useNotificationsStore} from '../core/notifications/notificationsStore';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {useRequestsStore} from '../core/social/requestsStore';
import {spacing} from '../theme';
import {JoinCode} from './JoinCode';

/** Home is a switch and a card: start a game, or join one with its code. */
export function HomeTab() {
  const {t} = useTranslation();
  const [way, setWay] = useState<'start' | 'join'>('start');
  return (
    <Screen style={styles.page} top={<Header over title={t('tabs.home')} center={<></>} right={<Notifications />} />}>
      <Segments
        label={t('play.way')}
        options={[
          {value: 'start', label: t('play.start')},
          {value: 'join', label: t('play.join')},
        ]}
        value={way}
        onChange={setWay}
      />
      <Arrive key={way}>
        <Card style={styles.card}>
          <Text color="soft" align="center">
            {t(way === 'start' ? 'play.startHelp' : 'play.joinHelp')}
          </Text>
          {way === 'start' ? <Start /> : <JoinCode />}
        </Card>
      </Arrive>
    </Screen>
  );
}

function Notifications() {
  const {t} = useTranslation();
  const navigation = useAppNavigation();
  const incoming = useRequestsStore(s => s.requests?.incoming);
  const {invites, lastReadAt} = useNotificationsStore();
  const count = useMemo(
    () => unreadCount(mergeFeed(incoming ?? [], invites ?? []), lastReadAt),
    [incoming, invites, lastReadAt],
  );
  return (
    <IconButton
      icon={Bell}
      badge={count}
      label={count > 0 ? t('notifications.a11yBellUnread', {count}) : t('notifications.a11yBell')}
      onPress={() => navigation.navigate('Notifications')}
    />
  );
}

function Start() {
  const {t} = useTranslation();
  const {createParty, busy} = useCreateParty();
  return (
    <Button
      look="main"
      label={busy ? t('home.creating') : t('play.startMatch')}
      disabled={busy}
      onPress={() => createParty()}
    />
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.sm, paddingBottom: TAB_BAR_SPACE, gap: spacing.lg},
  card: {gap: spacing.xl},
});
