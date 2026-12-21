import type { Locale } from './locale.js';
import type { Messages } from './messages.js';

declare module 'use-intl' {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
