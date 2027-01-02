import type {TFunction} from 'i18next';

/** When an invite or a request arrived: "5m ago", "2h ago", "3d ago". */
export function relativeTime(at: string, t: TFunction): string {
  const parsed = Date.parse(at);
  if (Number.isNaN(parsed)) {
    return '';
  }
  const mins = Math.max(0, Math.round((Date.now() - parsed) / 60_000));
  if (mins < 1) {
    return t('notifications.now');
  }
  if (mins < 60) {
    return t('notifications.agoMinutes', {count: mins});
  }
  if (mins < 60 * 24) {
    return t('notifications.agoHours', {count: Math.floor(mins / 60)});
  }
  return t('notifications.agoDays', {count: Math.floor(mins / (60 * 24))});
}
