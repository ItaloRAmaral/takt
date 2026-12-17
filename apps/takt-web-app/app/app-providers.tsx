import type { ReactNode } from 'react';
import { IntlProvider } from 'use-intl';
import { MESSAGES } from './i18n/messages.js';
import { useDocumentLanguage } from './i18n/use-document-language.js';
import type { AppStore } from './store/app-store.js';
import { AppStoreContext, useAppStore } from './store/app-store-context.js';

/** Gives the tree the app store and the texts of the chosen language. */
export function AppProviders({
  store,
  children,
}: {
  store: AppStore;
  children: ReactNode;
}) {
  return (
    <AppStoreContext value={store}>
      <LocalizedTree>{children}</LocalizedTree>
    </AppStoreContext>
  );
}

function LocalizedTree({ children }: { children: ReactNode }) {
  const locale = useAppStore((state) => state.locale);

  useDocumentLanguage(locale);

  return (
    <IntlProvider locale={locale} messages={MESSAGES[locale]} timeZone="UTC">
      {children}
    </IntlProvider>
  );
}
