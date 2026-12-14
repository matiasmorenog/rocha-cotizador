import { PwaInstallSettingsCard } from "@/components/pwa/pwa-install-settings-card";

/** Customer config tab “App” — PWA install only. */
export function CustomerAppConfigPanel() {
  return (
    <section className="w-full max-w-lg rounded-lg border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-neutral-500">
        App
      </h2>
      <p className="mb-4 text-sm text-neutral-600">
        Instalá Rocha Cotizador en el celular o escritorio.
      </p>
      <PwaInstallSettingsCard />
    </section>
  );
}
