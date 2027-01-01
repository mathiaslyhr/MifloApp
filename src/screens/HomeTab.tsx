import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Arrive, Button, Card, Count, Face, Form, Segments, SplitBar, Squad, Text} from '../core/ui';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {avatarUrlFor, getCachedProfile} from '../core/social/socialService';
import {cachedRival, fetchRival, type Rival} from '../core/stats/rival';
import {radii, spacing, useColors} from '../theme';
import {JoinCode} from './JoinCode';

/** Home: get into a match, and how it stands against the friend you played last. */
export function HomeTab() {
  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <Arrive>
        <MatchCard />
      </Arrive>
      <Arrive order={1}>
        <RivalCard />
      </Arrive>
    </ScrollView>
  );
}

/** One card, two ways in. Join takes the code right here. */
function MatchCard() {
  const {t} = useTranslation();
  const {createParty, busy} = useCreateParty();
  const [way, setWay] = useState<'start' | 'join'>('start');
  const [me, setMe] = useState<{name: string; photo: string | null} | null>(null);
  useEffect(() => {
    getCachedProfile().then(p => p && setMe({name: p.displayName, photo: avatarUrlFor(p.avatarPath)}));
  }, []);
  const you = {id: 'me', name: me?.name ?? t('lobby.you'), photo: me?.photo};
  return (
    <Card style={styles.match}>
      <Segments
        label={t('play.way')}
        options={[
          {value: 'start', label: t('play.start')},
          {value: 'join', label: t('play.join')},
        ]}
        value={way}
        onChange={setWay}
      />
      {/* Both sides are equally tall, so the card stands still when you switch. */}
      <Arrive key={way} style={styles.way}>
        {way === 'start' ? (
          <>
            <Squad players={[you]} free={t('lobby.free')} />
            <Button
              look="main"
              label={busy ? t('home.creating') : t('play.startMatch')}
              disabled={busy}
              onPress={() => createParty()}
            />
          </>
        ) : (
          <>
            <View style={styles.code}>
              <JoinCode />
            </View>
            <Text color="soft" align="center" style={styles.hint}>
              {t('play.codeHint')}
            </Text>
          </>
        )}
      </Arrive>
    </Card>
  );
}

function RivalCard() {
  const {t} = useTranslation();
  const colors = useColors();
  const [rival, setRival] = useState<Rival | null>(null);
  useEffect(() => {
    let here = true;
    // Last time's answer first, then the server's. Offline keeps the first.
    cachedRival()
      .then(saved => here && setRival(saved))
      .then(fetchRival)
      .then(fresh => here && setRival(fresh))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);

  if (!rival) {
    return (
      <Card style={styles.rival}>
        <View style={styles.between}>
          <Text variant="heading">{t('rival.empty')}</Text>
          <View style={styles.spots}>
            {[0, 1, 2, 3, 4].map(i => (
              <View key={i} style={[styles.spot, {borderColor: colors.off}]} />
            ))}
          </View>
        </View>
        <Text color="soft">{t('rival.emptyBody')}</Text>
      </Card>
    );
  }
  const {you, them, lastFive} = rival.record;
  return (
    <Card style={styles.rival}>
      <View style={styles.between}>
        <View style={styles.who}>
          <Face name={rival.name} photo={rival.photo} size={36} />
          <Text variant="heading" numberOfLines={1} style={styles.name}>
            {t('rival.title', {name: rival.name})}
          </Text>
        </View>
        <View style={styles.score}>
          <Count to={you} variant="title" />
          <Text variant="title" color="faint">
            :
          </Text>
          <Count to={them} variant="title" />
        </View>
      </View>
      <SplitBar you={you} them={them} />
      <View style={styles.between}>
        <Text color="soft">{t('rival.lastFive')}</Text>
        <Form outcomes={lastFive} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.lg, paddingBottom: spacing.lg, gap: spacing.md},
  match: {padding: spacing.lg, gap: spacing.xl},
  way: {height: 176, justifyContent: 'space-between'},
  code: {paddingTop: spacing.sm},
  hint: {paddingBottom: spacing.lg},
  rival: {gap: spacing.lg},
  between: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md},
  who: {flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  name: {flex: 1},
  score: {flexDirection: 'row', gap: 6},
  spots: {flexDirection: 'row', gap: 6},
  spot: {width: 24, height: 24, borderRadius: radii.pill, borderWidth: 2},
});
