import React, {useCallback, useEffect, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {Settings} from 'lucide-react-native';
import {useAppNavigation} from '../core/navigation';
import {avatarUrlFor, getCachedProfile} from '../core/social/socialService';
import {cachedRival, fetchRival, type Rival} from '../core/stats/rival';
import {
  Arrive,
  Button,
  Card,
  Count,
  Face,
  Form,
  IconButton,
  Mark,
  Screen,
  Shootout,
  SplitBar,
  Text,
  useBootStore,
} from '../core/ui';
import {spacing, useColors} from '../theme';

const LOGO = 40;

/** Where you land: how it stands with the mate you played last, and two ways to play. */
export function StartScreen() {
  const navigation = useAppNavigation();
  const {t} = useTranslation();
  const landed = useBootStore(s => s.phase) !== 'play';
  const logoShown = useBootStore(s => s.phase) === 'done';
  const logo = useRef<View>(null);
  // Undefined until we know, so the page never shows the wrong thing first.
  const [rival, setRival] = useState<Rival | null | undefined>();

  useFocusEffect(
    useCallback(() => {
      let here = true;
      cachedRival().then(saved => here && saved && setRival(saved));
      fetchRival()
        .then(fresh => here && setRival(fresh))
        .catch(() => here && setRival(now => now ?? null));
      return () => {
        here = false;
      };
    }, []),
  );

  return (
    <Screen>
      <View style={styles.top}>
        <View
          ref={logo}
          style={{opacity: logoShown ? 1 : 0}}
          onLayout={() =>
            logo.current?.measureInWindow((x, y) =>
              useBootStore.setState({spot: {x: x + LOGO / 2, y: y + LOGO / 2, size: LOGO}}),
            )
          }>
          <Mark size={LOGO} />
        </View>
        <Arrive when={landed}>
          <IconButton
            icon={Settings}
            label={t('settings.title')}
            onPress={() => navigation.navigate('Settings')}
          />
        </Arrive>
      </View>

      <View style={styles.middle}>
        {landed && rival !== undefined ? (
          rival ? <Standing rival={rival} /> : <FirstFive />
        ) : null}
      </View>

      <View style={styles.actions}>
        <Arrive when={landed} order={3}>
          <Button
            look="main"
            label={t('start.play')}
            onPress={() => navigation.navigate('GameMode', {gameType: 'hattrick'})}
          />
        </Arrive>
        <Arrive when={landed} order={4}>
          <Button label={t('start.join')} onPress={() => navigation.navigate('Join')} />
        </Arrive>
      </View>
    </Screen>
  );
}

function Title({title, body}: {title: string; body: string}) {
  return (
    <Arrive style={styles.title}>
      <Text variant="title" align="center" accessibilityRole="header">
        {title}
      </Text>
      <Text color="soft" align="center">
        {body}
      </Text>
    </Arrive>
  );
}

function Standing({rival: {name, photo, record}}: {rival: Rival}) {
  const {t} = useTranslation();
  const colors = useColors();
  const {you, them, games, lastFive} = record;
  const [me, setMe] = useState<{name: string; photo: string | null}>();
  useEffect(() => {
    getCachedProfile().then(
      p => p && setMe({name: p.displayName, photo: avatarUrlFor(p.avatarPath)}),
    );
  }, []);
  const title = you === them ? 'start.level' : you > them ? 'start.lead' : 'start.trail';
  return (
    <>
      <Title title={t(title, {name})} body={t('start.games', {count: games})} />
      <Arrive order={1}>
        <Card style={styles.card}>
          <View style={styles.sides}>
            <Side name={t('start.you')} face={me} />
            <View style={styles.score}>
              <Count to={you} />
              <Text variant="display" color="faint">
                :
              </Text>
              <Count to={them} />
            </View>
            <Side name={name} face={{name, photo}} />
          </View>
          <SplitBar you={you} them={them} />
          <View style={[styles.line, {backgroundColor: colors.line}]} />
          <View style={styles.last}>
            <Text color="soft">{t('start.lastFive')}</Text>
            <Form outcomes={lastFive} />
          </View>
        </Card>
      </Arrive>
    </>
  );
}

function Side({name, face}: {name: string; face?: {name: string; photo: string | null}}) {
  return (
    <View style={styles.side}>
      <Face name={face?.name ?? name} photo={face?.photo} size={56} />
      <Text variant="label" numberOfLines={1}>
        {name}
      </Text>
    </View>
  );
}

function FirstFive() {
  const {t} = useTranslation();
  return (
    <>
      <Title title={t('start.emptyTitle')} body={t('start.emptyBody')} />
      <Arrive order={1}>
        <Card style={styles.empty}>
          <Shootout shots={[]} size={44} label={t('start.emptyBody')} />
        </Card>
      </Arrive>
    </>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  middle: {flex: 1, justifyContent: 'center', gap: spacing.xl},
  title: {gap: spacing.xs},
  card: {gap: spacing.lg},
  sides: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  side: {width: 84, alignItems: 'center', gap: spacing.sm},
  score: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  line: {height: 1},
  last: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  empty: {alignItems: 'center', paddingVertical: spacing.xxl},
  actions: {gap: spacing.sm, paddingBottom: spacing.sm},
});
