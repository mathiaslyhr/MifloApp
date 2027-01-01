import React, {useEffect, useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Check} from 'lucide-react-native';
import {Arrive, Button, Card, Face, Gradient, Rule, Segments, TAB_BAR_SPACE, Text} from '../core/ui';
import {haptics} from '../core/haptics';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {formatLastActive} from '../core/social/friendDay';
import {presenceFor} from '../core/social/presence';
import {avatarUrlFor, fetchFriends} from '../core/social/socialService';
import type {SocialProfile} from '../core/social/types';
import {radii, spacing, tones, useColors} from '../theme';
import {JoinCode} from './JoinCode';

/** How many friends show before you ask for all of them. */
const FEW = 5;

/** Home is one switch with a card under it: start a game, or join one with its code. */
export function HomeTab() {
  const {t} = useTranslation();
  const [way, setWay] = useState<'start' | 'join'>('start');
  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <Segments
        label={t('play.way')}
        options={[
          {value: 'start', label: t('play.start')},
          {value: 'join', label: t('play.join')},
        ]}
        value={way}
        onChange={setWay}
      />
      <Arrive key={way}>{way === 'start' ? <StartCard /> : <JoinCard />}</Arrive>
    </ScrollView>
  );
}

/** Pick who to ask, or nobody: then you send the code yourself. */
function StartCard() {
  const {t} = useTranslation();
  const {createParty, busy} = useCreateParty();
  const [friends, setFriends] = useState<SocialProfile[]>([]);
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set());
  const [all, setAll] = useState(false);
  useEffect(() => {
    let here = true;
    fetchFriends()
      .then(list => here && setFriends(list))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);
  // Whoever was here last comes first: they are the ones most likely to say yes.
  const sorted = useMemo(
    () => [...friends].sort((a, b) => (b.lastSeenAt ?? '').localeCompare(a.lastSeenAt ?? '')),
    [friends],
  );

  function toggle(id: string) {
    haptics.tap();
    setPicked(now => {
      const next = new Set(now);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <Card style={styles.card}>
      {sorted.length > 0 ? (
        <>
          <Text variant="heading">{t('play.who')}</Text>
          <View>
            {(all ? sorted : sorted.slice(0, FEW)).map((friend, i) => (
              <React.Fragment key={friend.userId}>
                {i > 0 ? <Rule /> : null}
                <FriendRow friend={friend} on={picked.has(friend.userId)} onPress={() => toggle(friend.userId)} />
              </React.Fragment>
            ))}
          </View>
          {sorted.length > FEW ? (
            <Button
              label={all ? t('play.showFewer') : t('play.showAll', {count: sorted.length})}
              onPress={() => setAll(!all)}
            />
          ) : null}
        </>
      ) : (
        <View style={styles.intro}>
          <Text variant="heading">{t('play.startMatch')}</Text>
          <Text color="soft">{t('play.startBody')}</Text>
        </View>
      )}
      <Button
        look="main"
        label={
          busy
            ? t('home.creating')
            : picked.size > 0
              ? t('play.startWith', {count: picked.size})
              : t('play.startMatch')
        }
        disabled={busy}
        onPress={() => createParty(undefined, {invite: sorted.filter(f => picked.has(f.userId))})}
      />
    </Card>
  );
}

function FriendRow({friend, on, onPress}: {friend: SocialProfile; on: boolean; onPress: () => void}) {
  const {t} = useTranslation();
  const colors = useColors();
  const presence = presenceFor(friend.lastSeenAt, Date.now());
  const active = presence.online ? t('play.online') : formatLastActive(presence, t);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={friend.displayName}
      accessibilityState={{checked: on}}
      onPress={onPress}
      style={styles.friend}>
      <Face name={friend.displayName} photo={avatarUrlFor(friend.avatarPath)} size={40} />
      <View style={styles.name}>
        <Text variant="label" numberOfLines={1}>
          {friend.displayName}
        </Text>
        {active ? (
          <Text variant="small" color="soft" numberOfLines={1}>
            {active}
          </Text>
        ) : null}
      </View>
      <View style={[styles.tick, {borderColor: on ? 'transparent' : colors.faint}]}>
        {on ? (
          <>
            <Gradient diagonal />
            <View>
              <Check size={14} strokeWidth={3} color={tones.ink} />
            </View>
          </>
        ) : null}
      </View>
    </Pressable>
  );
}

function JoinCard() {
  const {t} = useTranslation();
  return (
    <Card style={styles.card}>
      <Text variant="heading">{t('join.prompt')}</Text>
      <JoinCode />
    </Card>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.sm, paddingBottom: TAB_BAR_SPACE, gap: spacing.md},
  card: {gap: spacing.lg},
  intro: {gap: spacing.xs},
  friend: {flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 60},
  name: {flex: 1},
  tick: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
});
