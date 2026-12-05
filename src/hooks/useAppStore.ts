import { useSyncExternalStore } from 'react';
import { getStoreSnapshot, subscribeStore, type AppDatabaseState } from '../lib/appStore.ts';

export function useAppStore(): AppDatabaseState {
  return useSyncExternalStore(subscribeStore, getStoreSnapshot, getStoreSnapshot);
}
