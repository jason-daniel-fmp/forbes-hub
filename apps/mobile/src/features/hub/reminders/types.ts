import type { Profile } from '../hubApi';
export interface ReminderProps {
  account: string;
  profile: Profile;
  onChange: (profile: Profile) => void;
  color: string;
}
