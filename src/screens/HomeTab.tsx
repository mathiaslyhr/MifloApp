import React, {useEffect, useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {CalendarDays, History, Trophy} from 'lucide-react-native';
import {
  Arrive,
  Button,
  Card,
  Face,
  Form,
  Meter,
  Row,
  ROW_INDENT,
  Rule,
  Segments,
  TAB_BAR_SPACE,
  Tag,
  Text,
} from '../core/ui';
import {relativeTime} from '../core/notifications/relativeTime';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {cachedRival, fetchRival, type Rival} from '../core/stats/rival';
import {spacing} from '../theme';
import {JoinCode} from './JoinCode';

/** Home is one switch with a card under it: start a match, or join one with its code. */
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
      <Arrive key={way} style={styles.cards}>
        {way === 'start' ? (
          <>
            <StartCard />
            <RivalCard />
          </>
        ) : (
          <JoinCard />
        )}
      </Arrive>
    </ScrollView>
  );
}

/** What happens, and who does it. */
function StartCard() {
  const {t} = useTranslation();
  const {createParty, busy} = useCreateParty();
  return (
    <Card style={styles.card}>
      <Text variant="heading">{t('play.startTitle')}</Text>
      <View style={styles.rows}>
        <Row label={t('play.makeCode')}>
          <Tag>{t('common.miflo')}</Tag>
        </Row>
        <Row label={t('play.typeCode')}>
          <Tag>{t('play.friends')}</Tag>
        </Row>
        <Row label={t('play.kickOff')}>
          <Tag>{t('lobby.you')}</Tag>
        </Row>
      </View>
      <Button
        look="main"
        label={busy ? t('home.creating') : t('play.startMatch')}
        disabled={busy}
        onPress={() => createParty()}
      />
    </Card>
  );
}

function JoinCard() {
  const {t} = useTranslation();
  return (
    <Card style={styles.card}>
      <Text variant="heading">{t('join.prompt')}</Text>
      <JoinCode />
      <Text color="soft">{t('play.codeHint')}</Text>
    </Card>
  );
}

/** How it stands against the friend you played last. Nothing until you have played one. */
function RivalCard() {
  const {t} = useTranslation();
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
    return null;
  }
  const {games, you, them, lastFive, lastPlayedAt} = rival.record;
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Face name={rival.name} photo={rival.photo} size={36} />
        <View style={styles.name}>
          <Text variant="heading" numberOfLines={1}>
            {t('rival.title', {name: rival.name})}
          </Text>
          <Text variant="small" color="soft">
            {games === 1 ? t('rival.gameOne') : t('rival.games', {count: games})}
          </Text>
        </View>
      </View>
      <Rule />
      <View style={styles.rows}>
        <Row fact icon={Trophy} label={t('rival.youWon')}>
          {you}
        </Row>
        <Row fact label={t('rival.theyWon', {name: rival.name})}>
          {them}
        </Row>
        {you + them > 0 ? (
          <View style={styles.meter}>
            <Meter share={you / (you + them)} />
          </View>
        ) : null}
        <Row fact icon={History} label={t('rival.lastFive')}>
          <Form outcomes={lastFive} />
        </Row>
      </View>
      <Rule />
      <Row fact icon={CalendarDays} label={t('rival.lastPlayed')}>
        {relativeTime(lastPlayedAt, t)}
      </Row>
    </Card>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.sm, paddingBottom: TAB_BAR_SPACE, gap: spacing.md},
  cards: {gap: spacing.md},
  card: {gap: spacing.lg},
  rows: {gap: spacing.md},
  head: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  name: {flex: 1},
  meter: {paddingLeft: ROW_INDENT},
});
