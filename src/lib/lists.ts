import type { IconName } from '@/components/Icon';
import type { ListKind } from '@/db/types';

export const LIST_META: Record<ListKind, { title: string; singular: string; text: string; icon: IconName; placeholder: string }> = {
  staff: {
    title: 'Staff',
    singular: 'staff member',
    text: 'People who issue and receive monitors at the counter',
    icon: 'id-card-outline',
    placeholder: 'Full name',
  },
  worker: {
    title: 'Crew',
    singular: 'person',
    text: 'People who take monitors into the field',
    icon: 'people-outline',
    placeholder: 'Full name',
  },
  asset: {
    title: 'Monitors',
    singular: 'monitor',
    text: 'Asset numbers of your 4-gas monitors',
    icon: 'hardware-chip-outline',
    placeholder: 'Asset number',
  },
  location: {
    title: 'Locations',
    singular: 'location',
    text: 'Job sites and yards',
    icon: 'location-outline',
    placeholder: 'Site name',
  },
  project: {
    title: 'Projects',
    singular: 'project',
    text: 'Project names',
    icon: 'briefcase-outline',
    placeholder: 'Project name',
  },
};

export const LIST_ORDER: ListKind[] = ['staff', 'worker', 'asset', 'location', 'project'];

export function isListKind(v: unknown): v is ListKind {
  return typeof v === 'string' && v in LIST_META;
}
