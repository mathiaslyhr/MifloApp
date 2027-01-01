import React from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {getById, type Criterion} from '../../data/football';
import {Text} from '../../core/ui';
import {radii, spacing, useScheme} from '../../theme';
import {ArtIcon} from './assets/ArtIcon';
import {criterionIcon, criterionImage} from './criterionIcon';
import {criterionLabel, criterionShortLabel} from './grid';

/** Nearly black crests, which would vanish on a dark page. */
const DARK_CRESTS = ['tottenham', 'inter-miami'];

type Props = {criterion: Criterion; size: number; /** The whole name, where there is room. */ full?: boolean};

/** What a row or a column asks for: the crest, flag, trophy, face or number, and its name. */
export function AxisArt({criterion, size, full}: Props) {
  const {t} = useTranslation();
  const scheme = useScheme();
  const onDisc = scheme === 'dark' && criterion.kind === 'club' && DARK_CRESTS.includes(criterion.clubId);
  const art = onDisc ? size - 10 : size;
  const name =
    criterion.kind === 'teammate'
      ? // Just the surname on the board: the face says it is a player.
        full
        ? `${t('hattrick.playedWith')} ${surname(criterion.playerId)}`
        : surname(criterion.playerId)
      : criterion.kind === 'shirtNumber'
        ? t(full ? 'hattrick.shirt' : 'hattrick.shirtShort')
        : full
          ? criterionLabel(criterion)
          : criterionShortLabel(criterion);
  return (
    <View style={styles.axis}>
      <View style={[styles.art, {width: size, height: size}, onDisc ? styles.disc : null]}>
        {criterion.kind === 'shirtNumber' ? (
          <Text variant="title" maxFontSizeMultiplier={1}>
            {criterion.number}
          </Text>
        ) : (
          <ArtIcon
            image={criterionImage(criterion)}
            emoji={criterionIcon(criterion)}
            imageStyle={{width: art, height: art}}
          />
        )}
      </View>
      <Text variant="small" color="soft" align="center" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} maxFontSizeMultiplier={1} style={full ? styles.small : null}>
        {name}
      </Text>
    </View>
  );
}

/** 'Messi, Lionel' is filed under the surname. */
const surname = (playerId: string) => (getById(playerId) ? playerId.split(',')[0] : '');

const styles = StyleSheet.create({
  axis: {alignItems: 'center', gap: spacing.xs, maxWidth: '100%'},
  art: {alignItems: 'center', justifyContent: 'center'},
  // Room for "Manchester United" twice on one line.
  small: {fontSize: 12, lineHeight: 16},
  disc: {backgroundColor: '#F2F2F3', borderRadius: radii.pill},
});
