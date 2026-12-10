import type { Persistence } from 'firebase/auth';

// The React Native build of @firebase/auth exports getReactNativePersistence at runtime
// (Metro picks the "react-native" export condition), but TypeScript resolves the default typings.
declare module '@firebase/auth' {
  export function getReactNativePersistence(storage: {
    setItem(key: string, value: string): Promise<void>;
    getItem(key: string): Promise<string | null>;
    removeItem(key: string): Promise<void>;
  }): Persistence;
}
