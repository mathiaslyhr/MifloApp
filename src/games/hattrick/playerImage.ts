import {getById} from '../../data/football';
import {PLAYER_AVATARS} from './assets/playerAvatars';
import {remotePortraitSource} from './assets/remoteArt';
import {flagImage, type ChipImage} from './criterionIcon';

/** Portrait for a footballer id, falling back to their nationality flag. */
export function playerImage(id: string): ChipImage {
  return (
    PLAYER_AVATARS[id] ??
    remotePortraitSource(id) ??
    flagImage(getById(id)?.nationality[0]) ??
    null
  );
}
