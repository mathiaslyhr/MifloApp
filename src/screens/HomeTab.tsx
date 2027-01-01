import React, {useState} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Arrive, Button, Card, Segments, TAB_BAR_SPACE, Text} from '../core/ui';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {spacing} from '../theme';
import {JoinCode} from './JoinCode';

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

function StartCard() {
  const {t} = useTranslation();
  const {createParty, busy} = useCreateParty();
  return (
    <Card style={styles.card}>
      <View style={styles.intro}>
        <Text variant="heading">{t('play.newGame')}</Text>
        <Text color="soft">{t('play.startBody')}</Text>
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
    </Card>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.sm, paddingBottom: TAB_BAR_SPACE, gap: spacing.md},
  card: {gap: spacing.lg},
  intro: {gap: spacing.xs},
});
