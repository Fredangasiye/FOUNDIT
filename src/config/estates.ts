export interface EstateOption {
  id: string;
  name: string;
  image?: string;
  description?: string;
}

// Customize this list with your real estates
export const ESTATES: EstateOption[] = [
  { id: 'huntingdon-terrace', name: 'Huntingdon Terrace', image: '/estates/huntingdon.jpg' },
  { id: 'greenwood', name: 'Greenwood Estate', image: '/estates/greenwood.jpg' },
  { id: 'oakridge', name: 'Oakridge Estate', image: '/estates/oakridge.jpg' },
  { id: 'lakeside', name: 'Lakeside Estate', image: '/estates/lakeside.jpg' }
];

