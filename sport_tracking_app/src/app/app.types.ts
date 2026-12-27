export type ViewId = 'home' | 'charts' | 'free' | 'settings';

export interface NavigationItem {
  id: ViewId;
  label: string;
  initial: string;
}
