import React, {useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Arrive, Button, Face, Header, Rule, Screen, Text, toast} from '../core/ui';
import {haptics} from '../core/haptics';
import {useAppNavigation} from '../core/navigation/types';
import {mergeFeed, refreshInvites, useNotificationsStore, type NotificationItem} from '../core/notifications/notificationsStore';
import {relativeTime} from '../core/notifications/relativeTime';
import {refreshFriendRequests, useRequestsStore} from '../core/social/requestsStore';
import {acceptFriendRequest} from '../core/social/socialService';
import {spacing} from '../theme';

/** Who invited you to a game, and who wants to be friends. Opening it reads it. */
export function NotificationsScreen() {
  const {t} = useTranslation();
  const incoming = useRequestsStore(s => s.requests?.incoming);
  const invites = useNotificationsStore(s => s.invites);
  const read = useNotificationsStore(s => s.markAllRead);
  const items = useMemo(() => mergeFeed(incoming ?? [], invites ?? []), [incoming, invites]);

  useEffect(() => {
    refreshInvites();
    refreshFriendRequests();
  }, []);
  // Also what comes in while you look at it.
  useEffect(read, [items, read]);

  return (
    <Screen top={<Header title={t('notifications.title')} />} style={styles.page}>
      {items.length === 0 ? (
        <Text color="soft" align="center" style={styles.none}>
          {t('notifications.empty')}
        </Text>
      ) : null}
      {items.map((item, i) => (
        <Arrive key={`${item.kind}${item.at}`} order={i} style={styles.item}>
          {i > 0 ? <Rule /> : null}
          <Item item={item} />
        </Arrive>
      ))}
    </Screen>
  );
}

function Item({item}: {item: NotificationItem}) {
  const {t} = useTranslation();
  const navigation = useAppNavigation();
  const invite = item.kind === 'invite' ? item.invite : null;
  const {userId, displayName: name} = item.kind === 'invite' ? item.invite.profile : item.request.profile;

  async function accept() {
    try {
      await acceptFriendRequest(userId);
      haptics.success();
      refreshFriendRequests();
    } catch {
      haptics.error();
      toast.error(t('social.errorAccept'));
    }
  }

  return (
    <View style={styles.row}>
      <Face name={name} size={40} />
      <View style={styles.words}>
        <Text variant="label">{t(invite ? 'notifications.invited' : 'notifications.friendRequest', {name})}</Text>
        <Text variant="small" color="soft">
          {relativeTime(item.at, t)}
        </Text>
      </View>
      {!invite ? (
        <Button small look="main" label={t('social.accept')} onPress={accept} />
      ) : invite.joinable && !invite.joined ? (
        <Button
          small
          look="main"
          label={t('notifications.join')}
          onPress={() => navigation.navigate('Join', {code: invite.code, now: true})}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.sm},
  none: {paddingTop: spacing.xxxl, paddingHorizontal: spacing.xl},
  item: {gap: spacing.md, paddingBottom: spacing.md},
  row: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  words: {flex: 1},
});
