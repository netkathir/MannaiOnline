"use client";

import { useSettings } from "@/hooks/use-collection";

/**
 * Terms & Conditions from Global Parameters GP-09: written text, an uploaded
 * file or an external URL, whichever the Administrator selected. The built-in
 * wording is only shown until something is configured.
 */
export default function TermsPage() {
  const [settings] = useSettings();
  const source = settings.termsSource;
  const text = settings.termsText?.trim() ?? "";
  const fileReady = Boolean(settings.termsFileData);
  const url = settings.termsUrl?.trim() ?? "";
  const configured = (source === "Write Text" && text !== "") || (source === "Upload File" && fileReady) || (source === "External URL" && url !== "");

  return (
    <article className="mx-auto max-w-3xl space-y-4 px-4 py-10 text-sm leading-relaxed text-slate-700">
      <h1 className="text-3xl font-bold text-slate-900">Terms &amp; Conditions</h1>

      {configured && source === "Write Text" ? (
        <div className="space-y-3 whitespace-pre-wrap">{text}</div>
      ) : null}

      {configured && source === "Upload File" ? (
        <div className="space-y-3">
          <p>The Terms &amp; Conditions are available as a document.</p>
          <a
            href={settings.termsFileData}
            download={settings.termsFileName || "terms-and-conditions"}
            className="bg-primary hover:bg-primary-hover inline-flex rounded-md px-5 py-2.5 text-sm font-bold text-white"
          >
            Download {settings.termsFileName || "Terms & Conditions"}
          </a>
        </div>
      ) : null}

      {configured && source === "External URL" ? (
        <div className="space-y-3">
          <p>The Terms &amp; Conditions are published on our website.</p>
          <a href={url} target="_blank" rel="noreferrer" className="bg-primary hover:bg-primary-hover inline-flex rounded-md px-5 py-2.5 text-sm font-bold text-white">
            Read the Terms &amp; Conditions
          </a>
        </div>
      ) : null}

      {!configured ? (
        <>
          <p className="rounded-md bg-amber-50 p-3 text-amber-800">The final Terms &amp; Conditions have not been published yet. The summary below applies until then.</p>
          <h2 className="pt-2 text-lg font-bold text-slate-900">Orders &amp; payment</h2>
          <p>An order is confirmed once online payment is verified. Prices are in Indian Rupees and exclude GST and delivery, which are shown at checkout.</p>
          <h2 className="pt-2 text-lg font-bold text-slate-900">Cancellation &amp; refunds</h2>
          <p>Orders may be cancelled only within the cancellation time limit shown on your order, and only before they are packed. Refunds are available for eligible cancellations only. Once the time limit has passed or the order is packed, cancellation and refunds are not permitted under these terms.</p>
          <h2 className="pt-2 text-lg font-bold text-slate-900">Delivery, installation &amp; warranty</h2>
          <p>Large appliances and furniture are delivered to your doorstep by our team or courier partner. Installation and demo for appliances, and assembly for furniture, are scheduled after delivery. Manufacturer warranty applies as per the brand&apos;s terms; please retain your GST invoice.</p>
          <h2 className="pt-2 text-lg font-bold text-slate-900">Enquiries</h2>
          <p>Furnishing project, quotation, home consultation, workshop and support enquiries are collected through this website. Quotations, negotiations, payments and delivery of those services take place outside this website.</p>
        </>
      ) : null}
    </article>
  );
}
