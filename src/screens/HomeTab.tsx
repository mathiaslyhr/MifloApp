import React, {useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Bell, UsersRound} from 'lucide-react-native';
import {Arrive, Button, Card, FreeSeat, IconButton, Screen, Seat, Segments, TAB_BAR_SPACE} from '../core/ui';
import {useAppNavigation} from '../core/navigation/types';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {spacing} from '../theme';
import {JoinCode} from './JoinCode';

/** As high as the boxes for the code, so the card keeps its size when you switch. */
const SEATS = 88;
const SEAT = 64;

/** Home is one card with a switch in it: start a game, or join one with its code. */
export function HomeTab() {
  const {t} = useTranslation();
  const navigation = useAppNavigation();
  const [way, setWay] = useState<'start' | 'join'>('start');
  return (
    <Screen
      style={styles.page}
      top={
        <View style={styles.top}>
          <IconButton icon={UsersRound} label={t('social.friends')} onPress={() => navigation.navigate('FriendsList')} />
          <IconButton
            icon={Bell}
            label={t('notifications.title')}
            onPress={() => navigation.navigate('Notifications')}
          />
        </View>
      }>
      <Card style={styles.card}>
        <Segments
          inCard
          label={t('play.way')}
          options={[
            {value: 'start', label: t('play.start')},
            {value: 'join', label: t('play.join')},
          ]}
          value={way}
          onChange={setWay}
        />
        <Arrive key={way}>{way === 'start' ? <Start /> : <JoinCode />}</Arrive>
      </Card>
    </Screen>
  );
}

/** You are number one and the captain. The rest of the seats are free. */
function Start() {
  const {t} = useTranslation();
  const {createParty, busy} = useCreateParty();
  return (
    <View style={styles.card}>
      <View style={styles.seats} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Seat size={SEAT} name="" number={1} mine captain />
        {[2, 3, 4].map(n => (
          <Arrive key={n} order={n}>
            <FreeSeat size={SEAT} label={`${n}`} />
          </Arrive>
        ))}
      </View>
      <Button
        look="main"
        label={busy ? t('home.creating') : t('play.startMatch')}
        disabled={busy}
        onPress={() => createParty()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: {paddingTop: spacing.xl, paddingBottom: TAB_BAR_SPACE},
  top: {height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  card: {gap: spacing.xl},
  seats: {height: SEATS, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
});
