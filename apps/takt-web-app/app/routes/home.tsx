import { useState } from 'react';
import { LanguageSelect } from '../i18n/language-select.js';
import { openLocaleStorage } from '../i18n/locale.js';
import { RunPanel } from '../results/run-panel.js';
import { PlantScene } from '../scene/plant-scene.js';
import { createBrowserWorker } from '../simulation/create-browser-worker.js';
import { createSimulationClient } from '../simulation/simulation-client.js';
import { useAppStore } from '../store/app-store-context.js';

/** The home page: the language, the plant in 3D and the run panel. */
export default function Home() {
  const [storage] = useState(() => openLocaleStorage(() => localStorage));
  const plant = useAppStore((state) => state.plant);
  const [client] = useState(() => createSimulationClient(createBrowserWorker));

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Takt</h1>
        <LanguageSelect storage={storage} />
      </header>
      <div className="h-96 rounded border border-slate-300">
        <PlantScene plant={plant} />
      </div>
      <RunPanel client={client} />
    </main>
  );
}
