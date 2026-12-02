export const metadata = { title: "Privacy Notice" };

export default function PrivacyPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-10 text-sm leading-relaxed text-slate-700">
      <h1 className="text-3xl font-bold text-slate-900">Privacy Notice</h1>
      <p className="rounded-md bg-amber-50 p-3 text-amber-800">Placeholder text for the Phase 1 demo. Final legal copy will be supplied by the store operator.</p>
      <h2 className="pt-2 text-lg font-bold text-slate-900">What we collect</h2>
      <p>Account details, delivery addresses, order history and the enquiries you submit. In this demo everything stays in your own browser.</p>
      <h2 className="pt-2 text-lg font-bold text-slate-900">How we use it</h2>
      <p>To process orders, provide support and send transactional notifications.</p>
    </article>
  );
}
