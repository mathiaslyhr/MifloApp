import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useRoute, type RouteProp} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {CircleUserRound, Rocket} from 'lucide-react-native';
import type {RootStackParamList} from '../core/navigation';
import {
  Arrive,
  Mark,
  Screen,
  TabBar,
  TAB_BAR_SPACE,
  TAB_ICON,
  Text,
  useBootStore,
} from '../core/ui';
import {spacing} from '../theme';
import {AppearancePicker} from './AppearancePicker';

const TABS = [
  {
    value: 'home',
    icon: (on: boolean, color: string) => <Mark size={TAB_ICON} off={on ? undefined : color} />,
  },
  {value: 'play', icon: (_: boolean, color: string) => <Rocket size={TAB_ICON} strokeWidth={2} color={color} />},
  {value: 'profile', icon: (_: boolean, color: string) => <CircleUserRound size={TAB_ICON} strokeWidth={2} color={color} />},
] as const;

type Tab = (typeof TABS)[number]['value'];

/** The three pages with the nav bar. Everything else is pushed on top of it. */
export function TabsScreen() {
  const {t} = useTranslation();
  const {params} = useRoute<RouteProp<RootStackParamList, 'Tabs'>>();
  const [tab, setTab] = useState<Tab>('home');
  const landed = useBootStore(s => s.phase) !== 'play';

  // A tapped push or link asks for a page. Friends live on Profile.
  useEffect(() => {
    const wanted = params?.addCode ? 'profile' : params?.tab;
    if (wanted) {
      setTab(TABS.find(x => x.value === wanted)?.value ?? 'home');
    }
  }, [params]);

  return (
    <View style={styles.root}>
      <Screen style={styles.page}>
        {tab === 'home' ? null : (
          <Arrive key={tab}>
            <Text variant="title" accessibilityRole="header" style={styles.title}>
              {t(`tabs.${tab}`)}
            </Text>
            {tab === 'profile' ? <AppearancePicker /> : null}
          </Arrive>
        )}
      </Screen>
      <View style={styles.dock} pointerEvents="box-none">
        <Arrive when={landed}>
          <TabBar
            tabs={TABS.map(x => ({...x, label: t(`tabs.${x.value}`)}))}
            value={tab}
            onChange={setTab}
          />
        </Arrive>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},
  page: {paddingBottom: TAB_BAR_SPACE},
  title: {paddingTop: spacing.md},
  dock: {position: 'absolute', left: 0, right: 0, bottom: 0},
});
