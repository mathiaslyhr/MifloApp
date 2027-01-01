import React, {useState} from 'react';
import {StyleSheet, TextInput, View} from 'react-native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import {Button, Header, Screen, Text, toast} from '../core/ui';
import {haptics} from '../core/haptics';
import type {RootStackParamList} from '../core/navigation';
import {useCreateParty} from '../core/rooms/useCreateParty';
import {createProfile, isNameTakenError} from '../core/social/socialService';
import {radii, spacing, type, useColors} from '../theme';

/** Only for someone without a profile: pick a name, then carry on into the match you wanted. */
export function NameScreen({navigation, route}: NativeStackScreenProps<RootStackParamList, 'Name'>) {
  const {t} = useTranslation();
  const colors = useColors();
  const {createParty} = useCreateParty();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const ready = name.trim().length > 0 && !busy;

  async function save() {
    if (!ready) {
      return;
    }
    setBusy(true);
    try {
      await createProfile(name.trim());
      const code = route.params?.code;
      if (code) {
        navigation.replace('Join', {code, now: true});
        return;
      }
      await createParty(undefined, {replace: true});
    } catch (err) {
      haptics.error();
      toast.error(isNameTakenError(err) ? t('setup.nameTaken') : t('setup.createError'));
    }
    setBusy(false);
  }

  return (
    <Screen top={<Header title={t('setup.nameTitle')} />}>
      <View style={styles.body}>
        <Text color="soft">{t('setup.nameSubtitle')}</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          onSubmitEditing={save}
          placeholder={t('setup.namePlaceholder')}
          placeholderTextColor={colors.faint}
          selectionColor={colors.text}
          autoFocus
          autoCorrect={false}
          maxLength={20}
          returnKeyType="go"
          accessibilityLabel={t('setup.namePlaceholder')}
          style={[
            type.heading,
            styles.field,
            {color: colors.text, backgroundColor: colors.up, borderColor: colors.edge},
          ]}
        />
        <Button look="main" label={t('setup.continue')} onPress={save} disabled={!ready} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {paddingTop: spacing.md, gap: spacing.lg},
  field: {height: 52, paddingHorizontal: spacing.xl, borderRadius: radii.pill, borderWidth: 1, lineHeight: undefined},
});
