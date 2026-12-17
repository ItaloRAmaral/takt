import demoLine from '@takt/plant-schema/examples/demo-line.json' with { type: 'json' };
import { useState, type ReactNode } from 'react';
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  useLoaderData,
} from 'react-router';
import { AppProviders } from './app-providers.js';
import { UnexpectedErrorPage } from './errors/unexpected-error-page.js';
import { loadAppData } from './load-app-data.js';
import { createAppStore } from './store/app-store.js';

import './app.css';

/** Reads the browser language and storage and validates the demo plant, once. */
export function clientLoader() {
  return loadAppData(navigator.languages, () => localStorage, demoLine);
}

/** The HTML document around every page. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Takt</title>
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** What shows while the client loader runs: an empty, busy page. */
export function HydrateFallback() {
  return <main aria-busy="true" />;
}

/** What shows when the app fails: the generic page in both languages. */
export function ErrorBoundary() {
  return <UnexpectedErrorPage />;
}

/** The root route: creates the app store once and renders the matched page. */
export default function App() {
  const { plant, locale } = useLoaderData<typeof clientLoader>();
  const [store] = useState(() => createAppStore({ plant, locale }));

  return (
    <AppProviders store={store}>
      <Outlet />
    </AppProviders>
  );
}
