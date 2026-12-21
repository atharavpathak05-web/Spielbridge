export const metadata = { title: "Impressum · Spielbridge" };

// TODO(legal): German law (§5 DDG) requires full company name, address, contact,
// register number and VAT ID here once the business is registered.
export default function ImpressumPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold">Impressum</h1>
      <p className="mt-4 rounded bg-amber-50 p-3 text-sm">To be completed once the business is registered.</p>
    </main>
  );
}
