"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { SiteHeader, SiteFooter } from "./components/Brand";
import "./tracking.css";

const supabase = createClient(
process.env.NEXT_PUBLIC_SUPABASE_URL,
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Home() {
const [trackingNumber, setTrackingNumber] = useState("");
const [delivery, setDelivery] = useState(null);
const [error, setError] = useState("");
const [loading, setLoading] = useState(false);

useEffect(() => {
const reference = new URLSearchParams(window.location.search).get("ref");
if (reference?.trim()) {
setTrackingNumber(reference.trim().toUpperCase());
lookupDelivery(reference);
}
}, []);

function trackDelivery(e) {
e.preventDefault();
lookupDelivery(trackingNumber);
}

async function lookupDelivery(reference) {
setLoading(true);
setError("");
setDelivery(null);
const number = reference.trim().toUpperCase();
if (!number) {
setError("Enter your tracking reference, for example REC-1010. You’ll find it in your delivery confirmation.");
setLoading(false);
return;
}
try {
const { data, error } = await supabase.from("Deliveries").select("*").eq("tracking_number", number).is("deleted_at", null).maybeSingle();
if (error) throw error;
if (!data) {
setError("We couldn’t find that delivery. Check the reference in your confirmation, including the REC- prefix, and try again. If you’ve just booked, the tracking record may not be available yet.");
return;
}
setDelivery(data);
} catch {
setError("We couldn’t load your delivery update. Please try again in a moment, or contact us for help.");
} finally {
setLoading(false);
}
}

const estimatedDelivery = delivery?.estimated_delivery && !Number.isNaN(new Date(delivery.estimated_delivery).getTime()) ? delivery.estimated_delivery : null;
const estimatePassed = estimatedDelivery && new Date(estimatedDelivery).getTime() < Date.now();

const stages = ["Booked", "Collected", "In Transit", "Delivered"];

const currentStageIndex = delivery
? stages.indexOf(delivery.status)
: -1;

function formatDate(value) {
if (!value || Number.isNaN(new Date(value).getTime())) return "";

return new Date(value).toLocaleString("en-GB", {
day: "2-digit",
month: "2-digit",
year: "numeric",
hour: "2-digit",
minute: "2-digit",
timeZone: "Europe/London",
});
}

function escapeHtml(value) {
return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

function downloadPOD() {
if (!delivery) return;

const podWindow = window.open("", "_blank");

if (!podWindow) {
alert("Please allow pop-ups to download the proof of delivery.");
return;
}

const deliveredTime = delivery.delivered_at
? formatDate(delivery.delivered_at)
: "Not recorded";

const estimatedTime = delivery.estimated_delivery
? formatDate(delivery.estimated_delivery)
: "Not recorded";

podWindow.document.write(`
<!DOCTYPE html>
<html lang="en">
<head>
<title>${escapeHtml(delivery.tracking_number)} - Proof of Delivery</title>

<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
*{box-sizing:border-box}body{font:14px/1.5 Arial,Helvetica,sans-serif;margin:0;padding:32px 24px;color:#20212a;background:#eef0f4}.pod{max-width:800px;margin:auto;background:#fff;border:1px solid #e0e2e7;border-radius:16px;padding:38px}.header{border-bottom:3px solid #d71643;padding-bottom:22px;margin-bottom:22px}.company{font-size:23px;font-weight:700;letter-spacing:-.5px;margin:0}.subtitle{color:#d71643;font-size:11px;font-weight:700;letter-spacing:1.5px;margin-top:7px}.reference{margin:0 0 16px;padding:14px 16px;background:#f4f4f7;border-radius:8px;font-size:15px}.row{display:grid;grid-template-columns:155px 1fr;gap:20px;padding:11px 0;border-bottom:1px solid #e7e7ed;overflow-wrap:anywhere}.label{font-size:12px;font-weight:700;color:#71717e}.status{color:#167451;font-weight:700}.photo-section{margin-top:22px;break-inside:avoid}.photo-section h2{font-size:15px;margin:0 0 12px}.photo{display:block;width:100%;height:290px;object-fit:contain;background:#f7f7f9;border:1px solid #e0e0e7;border-radius:9px}.confirmation{margin-top:22px;padding:14px 16px;border-left:3px solid #d71643;background:#f7f7f9;font-size:12px;break-inside:avoid}.footer{display:flex;justify-content:space-between;gap:16px;margin-top:24px;padding-top:15px;border-top:1px solid #e7e7ed;font-size:10px;color:#777781}.tagline{font-weight:700;letter-spacing:.5px}.print-toolbar{max-width:800px;margin:0 auto 16px;display:flex;align-items:center;justify-content:space-between;gap:14px;font-size:12px;color:#676775}.print-toolbar button{border:0;border-radius:8px;padding:12px 18px;color:#fff;background:#d71643;font-weight:700;cursor:pointer}@media(max-width:540px){body{padding:16px 12px}.pod{padding:24px 20px;border-radius:12px}.company{font-size:20px}.row{grid-template-columns:1fr;gap:4px}.photo{height:260px}.footer{flex-direction:column;gap:6px}.print-toolbar{align-items:flex-start}.print-toolbar span{max-width:170px}}@page{size:A4;margin:15mm}@media print{body{background:#fff;padding:0;font-size:11px}.pod{max-width:none;border:0;border-radius:0;padding:0}.print-toolbar{display:none}.header{padding-bottom:15px;margin-bottom:16px}.row{grid-template-columns:145px 1fr;padding:8px 0}.photo{height:260px}.confirmation{margin-top:16px}.footer{flex-direction:row;margin-top:20px}}
</style>
</head>

<body>
<div class="print-toolbar"><span>Your delivery record, ready to save or print.</span><button type="button" onclick="window.print()">Save as PDF / Print</button></div>
<div class="pod">

<div class="header">
<p class="company">Richmond Express Couriers</p>
<div class="subtitle">PROOF OF DELIVERY</div>
</div>

<div class="reference">
<strong>Tracking Number:</strong>
${escapeHtml(delivery.tracking_number || "")}
</div>

<div class="row">
<span class="label">Delivery Status</span>
<span class="status">${escapeHtml(delivery.status || "")}</span>
</div>

<div class="row">
<span class="label">Collection</span>
<span>${escapeHtml(delivery.collection_address || "Not recorded")}</span>
</div>

<div class="row">
<span class="label">Destination</span>
<span>${escapeHtml(delivery.delivery_address || "Not recorded")}</span>
</div>

<div class="row">
<span class="label">Original estimate</span>
<span>${estimatedTime}</span>
</div>

<div class="row">
<span class="label">Delivered at</span>
<span>${deliveredTime}</span>
</div>

<div class="row">
<span class="label">Received by</span>
<span>${escapeHtml(delivery.received_by || "Not recorded")}</span>
</div>

${
delivery.pod_photo
? `
<div class="photo-section">
<h2>Photographic Proof of Delivery</h2>

<img
class="photo"
src="${escapeHtml(delivery.pod_photo)}"
alt="Proof of Delivery"
/>
</div>
`
: ""
}

<div class="confirmation">
This document confirms that the delivery shown above
was completed by Richmond Express Couriers.
</div>

<div class="footer">
Richmond Express Couriers

<div class="tagline">
FAST. RELIABLE. DELIVERED.
</div>
</div>

</div>

<script>
window.onload = function() {
setTimeout(function() {
window.print();
}, 800);
};
</script>

</body>
</html>
`);

podWindow.document.close();
}

  return (
    <div className="tracking-page">
      <SiteHeader />
      <main id="main-content" className="tracking-app">
        <section className="tracking-hero" aria-labelledby="tracking-title">
          <div className="tracking-hero-copy">
            <p className="tracking-kicker">Richmond Express Couriers</p>
            <h1 id="tracking-title">Track your delivery</h1>
            <p className="tracking-intro">
              Enter your reference to check your delivery status, estimated arrival and proof of delivery.
            </p>
          </div>
        </section>

        <div className="tracking-shell">
          <form className="tracking-search" onSubmit={trackDelivery}>
            <label htmlFor="tracking-number">Tracking number</label>
            <div className="tracking-search-row">
              <input
                id="tracking-number"
                aria-describedby="tracking-hint"
                aria-invalid={Boolean(error)}
                autoCapitalize="characters"
                spellCheck={false}
                type="text"
                placeholder="e.g. REC-1010"
                value={trackingNumber}
                onChange={e => {
                  setTrackingNumber(e.target.value);
                  setError("");
                }}
              />
              <button className="tracking-button" type="submit" disabled={loading}>
                {loading ? "Finding delivery…" : "Track delivery"}
              </button>
            </div>
            <p className="tracking-hint" id="tracking-hint">
              Enter the full reference from your delivery confirmation, including REC-. Can’t find it?{" "}
              <a href="tel:+447368922515">Call us</a> or{" "}
              <a href="https://wa.me/447368922515">WhatsApp us</a>.
            </p>
          </form>

          {error && (
            <div className="tracking-error" role="alert">
              <p>{error}</p>
              <p>Need help? <a href="tel:+447368922515">Call 07368 922515</a> or{" "}
                <a href="https://wa.me/447368922515">WhatsApp us</a> with your reference.
              </p>
            </div>
          )}

          <div aria-live="polite" aria-busy={loading}>
            {delivery && (
              <section className="tracking-result" aria-labelledby="delivery-reference">
                <header className="tracking-result-heading">
                  <div>
                    <p className="tracking-kicker">Delivery overview</p>
                    <h2 id="delivery-reference">{delivery.tracking_number}</h2>
                  </div>
                  <span className={"tracking-status" + (delivery.status === "Delivered" ? " delivered" : "")}>
                    {delivery.status === "Delivered" ? "✓ Delivered" : delivery.status || "Awaiting update"}
                  </span>
                </header>

                <div className="tracking-summary">
                  <strong>
                    {delivery.status === "Delivered" ? "Your delivery is complete." :
                      delivery.status === "In Transit" ? "Your delivery is on the road." :
                      delivery.status === "Collected" ? "Your goods have been collected." :
                      delivery.status === "Booked" ? "Your delivery is booked." : "Your latest delivery update."}
                  </strong>
                  <span>
                    {delivery.status === "Delivered"
                      ? (delivery.delivered_at ? "Delivered " + formatDate(delivery.delivered_at) : "Delivery confirmed")
                      : "Check your delivery progress below."}
                  </span>
                </div>

                {delivery.status !== "Delivered" && (
                  <section className="tracking-arrival" aria-label="Delivery estimate">
                    <p className="tracking-kicker">
                      {estimatedDelivery ? (estimatePassed ? "Last delivery estimate" : "Estimated delivery") : "Delivery estimate"}
                    </p>
                    <h3>{estimatedDelivery ? formatDate(estimatedDelivery) : "Time to be confirmed"}</h3>
                    <p>
                      {estimatedDelivery
                        ? (estimatePassed
                          ? "This estimated time has passed. We’re awaiting a further update; please contact us if you need the latest arrival information."
                          : "UK time. This is an estimate and may change as your delivery progresses.")
                        : "An estimated arrival time hasn’t been added yet. Check back here, or contact us for an update."}
                    </p>
                  </section>
                )}

                <ol className="tracking-timeline" aria-label="Delivery progress" role="list">
                  {stages.map((stage, index) => (
                    <li
                      key={stage}
                      className={(index <= currentStageIndex ? "complete " : "") + (index === currentStageIndex ? "current" : "")}
                      aria-current={index === currentStageIndex ? "step" : undefined}
                    >
                      <span className="tracking-step" aria-hidden="true">{index <= currentStageIndex ? "✓" : index + 1}</span>
                      <span>{stage}</span>
                    </li>
                  ))}
                </ol>

                <div className="tracking-detail-grid">
                  <section className="tracking-card">
                    <h3>Delivery route</h3>
                    <dl className="tracking-route">
                      <div>
                        <dt>Collection</dt>
                        <dd>{delivery.collection_address || "Not recorded"}</dd>
                      </div>
                      <div>
                        <dt>Destination</dt>
                        <dd>{delivery.delivery_address || "Not recorded"}</dd>
                      </div>
                    </dl>
                  </section>
                  <section className="tracking-card">
                    <h3>Delivery details</h3>
                    <dl className="tracking-detail-list">
                      {delivery.status === "Delivered" && (
                        <div>
                          <dt>Delivered at</dt>
                          <dd>{delivery.delivered_at ? formatDate(delivery.delivered_at) : "Not recorded"}</dd>
                        </div>
                      )}
                      {delivery.received_by && (
                        <div>
                          <dt>Received by</dt>
                          <dd>{delivery.received_by}</dd>
                        </div>
                      )}
                      <div>
                        <dt>{delivery.status === "Delivered" ? "Original estimate" : "Estimated delivery"}</dt>
                        <dd>{delivery.estimated_delivery ? formatDate(delivery.estimated_delivery) : "To be confirmed"}</dd>
                      </div>
                    </dl>
                  </section>
                </div>

                {(delivery.pod_photo || delivery.status === "Delivered") && (
                  <section className={"tracking-card tracking-proof" + (delivery.pod_photo ? " with-photo" : "")}>
                    {delivery.pod_photo && (
                      <a href={delivery.pod_photo} target="_blank" rel="noopener noreferrer" aria-label="Open full-size proof of delivery photo">
                        <img className="tracking-proof-image" src={delivery.pod_photo} alt="Photographic proof of delivery" />
                      </a>
                    )}
                    <div>
                      <h3>Proof of delivery</h3>
                      <p>
                        {delivery.pod_photo
                          ? "View the original photograph or save a copy of your delivery record."
                          : "Save a copy of your delivery record. No photograph has been added."}
                      </p>
                      <div className="tracking-proof-actions">
                        {delivery.status === "Delivered" && (
                          <button className="tracking-button" type="button" onClick={downloadPOD}>Print / save as PDF</button>
                        )}
                        {delivery.pod_photo && (
                          <a className="tracking-button tracking-photo-link" href={delivery.pod_photo} target="_blank" rel="noopener noreferrer">
                            View full photo ↗
                          </a>
                        )}
                      </div>
                      {delivery.status === "Delivered" && (
                        <p className="tracking-download-note">
                          Opens your delivery record in a new tab. Choose “Save as PDF” in the print options to keep a copy.
                          If it doesn’t open, allow pop-ups for this site.
                        </p>
                      )}
                    </div>
                  </section>
                )}
              </section>
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
