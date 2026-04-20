import AirtableBrowser from "./AirtableBrowser";

export default function Home() {
  return (
    <main className="flex-1 flex flex-col">
      <header className="border-b border-black/10 dark:border-white/10 px-6 py-4">
        <h1 className="text-lg font-semibold">jttw-airtable</h1>
        <p className="text-sm text-black/60 dark:text-white/60">
          Browse and edit records in your Airtable bases.
        </p>
      </header>
      <AirtableBrowser />
    </main>
  );
}
