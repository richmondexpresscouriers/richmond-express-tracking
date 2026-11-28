"use client";

import { useEffect, useState } from "react";
import { SiteHeader, SiteFooter } from "../components/Brand";
import { supabase } from "../lib/supabaseClient";
import "./dashboard.css";

export default function AdminPage() {
const [deliveries, setDeliveries] = useState([]);
const [loading, setLoading] = useState(false);
const [message, setMessage] = useState("");
const [createdTracking, setCreatedTracking] = useState("");
const [copyFallback, setCopyFallback] = useState("");
const [showDeleted, setShowDeleted] = useState(false);

const [customerName, setCustomerName] = useState("");
const [customerPhone, setCustomerPhone] = useState("");
const [customerEmail, setCustomerEmail] = useState("");
const [deliveryNotes, setDeliveryNotes] = useState("");
const [collectionAddress, setCollectionAddress] = useState("");
const [deliveryAddress, setDeliveryAddress] = useState("");
const [estimatedDelivery, setEstimatedDelivery] = useState("");

const [selectedTracking, setSelectedTracking] = useState("");
const [status, setStatus] = useState("Booked");
const [receivedBy, setReceivedBy] = useState("");
const [podFile, setPodFile] = useState(null);
const [existingPod, setExistingPod] = useState("");

useEffect(() => {
checkLogin();
}, []);

async function checkLogin() {
const {
data: { session },
} = await supabase.auth.getSession();

if (!session) {
window.location.href = "/login";
return;
}

await loadDeliveries();
}

async function loadDeliveries() {
const { data, error } = await supabase
.from("Deliveries")
.select("*")
.order("id", { ascending: false });

if (error) {
setMessage("Could not load deliveries: " + error.message);
return;
}

setDeliveries(data || []);
}

async function getNextTrackingNumber() {
const { data, error } = await supabase
.from("Deliveries")
.select("tracking_number")
.order("id", { ascending: false })
.limit(1);

if (error || !data || data.length === 0) {
return "REC-1001";
}

const lastTracking = data[0]?.tracking_number || "REC-1000";
const lastNumber = parseInt(
lastTracking.replace("REC-", ""),
10
);

if (Number.isNaN(lastNumber)) {
return "REC-1001";
}

return `REC-${String(lastNumber + 1).padStart(4, "0")}`;
}

function trackingLink(reference) {
return "https://track.richmondexpresscouriers.co.uk/?ref=" + encodeURIComponent(reference);
}

async function copyTracking(reference, includeMessage = false) {
const link = trackingLink(reference);
const text = includeMessage
? "Richmond Express Couriers\nYour delivery reference: " + reference + "\nTrack your delivery and view the latest updates here:\n" + link + "\nNeed help? Call 07368 922515."
: link;
setCopyFallback("");
try {
await navigator.clipboard.writeText(text);
setMessage((includeMessage ? "Customer message" : "Tracking link") + " copied for " + reference + ". Paste it into your email or WhatsApp message.");
} catch {
setCopyFallback(text);
setMessage("Automatic copying is unavailable. Select and copy the text below.");
}
}

async function addDelivery(e) {
e.preventDefault();

setLoading(true);
setMessage("");

const trackingNumber = await getNextTrackingNumber();

const { error } = await supabase
.from("Deliveries")
.insert([
{
tracking_number: trackingNumber,
customer_name: customerName.trim() || null,
customer_phone: customerPhone.trim() || null,
customer_email: customerEmail.trim() || null,
delivery_notes: deliveryNotes.trim() || null,
collection_address: collectionAddress.trim(),
delivery_address: deliveryAddress.trim(),
estimated_delivery: estimatedDelivery || null,
status: "Booked",
},
]);

if (error) {
setMessage("Could not add delivery: " + error.message);
setLoading(false);
return;
}

setCreatedTracking(trackingNumber);
setCustomerName("");
setCustomerPhone("");
setCustomerEmail("");
setDeliveryNotes("");
setCollectionAddress("");
setDeliveryAddress("");
setEstimatedDelivery("");

setMessage(
`Delivery created successfully — ${trackingNumber}`
);

await loadDeliveries();
setLoading(false);
}

function selectDelivery(delivery) {
setSelectedTracking(delivery.tracking_number);
setActivePanel("update");
setMessage("");
setStatus(delivery.status || "Booked");
setReceivedBy(delivery.received_by || "");
setExistingPod(delivery.pod_photo || "");
setPodFile(null);

setTimeout(() => {
document
.getElementById("update-delivery")
?.scrollIntoView({
behavior: "smooth",
block: "start",
});
}, 100);
}

async function updateDelivery(e) {
e.preventDefault();

if (!selectedTracking) {
setMessage("Please select a delivery first.");
return;
}

setLoading(true);
setMessage("");

const updates = {
status,
};

if (status === "Delivered") {
if (!receivedBy.trim()) {
setMessage(
"Please enter the name of the person who received the delivery."
);
setLoading(false);
return;
}

updates.received_by = receivedBy.trim();
updates.delivered_at = new Date().toISOString();

if (podFile) {
const {
data: { user },
error: userError,
} = await supabase.auth.getUser();

if (userError || !user) {
setMessage(
"You need to be logged in to upload a POD photo."
);
setLoading(false);
return;
}

const extension =
podFile.name
?.split(".")
.pop()
?.toLowerCase() || "jpg";

const filePath =
`${user.id}/${selectedTracking}-${Date.now()}.${extension}`;

const { error: uploadError } =
await supabase.storage
.from("pod-photos")
.upload(filePath, podFile, {
upsert: false,
});

if (uploadError) {
setMessage(
"POD photo upload failed: " +
uploadError.message
);
setLoading(false);
return;
}

const { data: publicUrlData } =
supabase.storage
.from("pod-photos")
.getPublicUrl(filePath);

updates.pod_photo =
publicUrlData.publicUrl;
}
}

const { error } = await supabase
.from("Deliveries")
.update(updates)
.eq("tracking_number", selectedTracking);

if (error) {
setMessage(
"Could not update delivery: " + error.message
);
setLoading(false);
return;
}

setMessage(
`${selectedTracking} updated successfully.`
);

await loadDeliveries();
setLoading(false);
}

async function signOut() {
await supabase.auth.signOut();
window.location.href = "/login";
}

async function changeDeletedState(delivery, restore = false) {
if (loading) return;
if (!restore && !window.confirm(`Delete job ${delivery.tracking_number}?\n\nIt will disappear from your active jobs and customer tracking. You can restore it from Deleted jobs.`)) return;
setLoading(true);
setMessage("");
try {
const { data, error } = await supabase.from("Deliveries")
.update({ deleted_at: restore ? null : new Date().toISOString() })
.eq("id", delivery.id).select("id").maybeSingle();
if (error) throw error;
if (!data) throw new Error("The job could not be changed. Refresh the page and check your access.");
if (selectedTracking === delivery.tracking_number) {
setSelectedTracking("");
setExistingPod("");
setPodFile(null);
}
if (createdTracking === delivery.tracking_number) setCreatedTracking("");
setCopyFallback("");
setMessage(`${delivery.tracking_number} ${restore ? "restored" : "moved to Deleted jobs"}.`);
await loadDeliveries();
} catch (error) {
setMessage(`Could not ${restore ? "restore" : "delete"} job: ${error.message}`);
} finally {
setLoading(false);
}
}

const [activePanel, setActivePanel] = useState("deliveries");
const [search, setSearch] = useState("");
const [statusFilter, setStatusFilter] = useState("All");
const statuses = ["Booked", "Collected", "In Transit", "Delivered"];
const activeDeliveries = deliveries.filter(delivery => !delivery.deleted_at);
const listedDeliveries = deliveries.filter(delivery => Boolean(delivery.deleted_at) === showDeleted);
const visibleDeliveries = listedDeliveries.filter((delivery) => {
const matchesStatus = statusFilter === "All" || (statusFilter === "Active" ? delivery.status !== "Delivered" : delivery.status === statusFilter);
const query = search.trim().toLowerCase();
return matchesStatus && [delivery.tracking_number, delivery.customer_name, delivery.customer_phone, delivery.customer_email, delivery.collection_address, delivery.delivery_address].some(value => String(value || "").toLowerCase().includes(query));
});
const selectedDelivery = deliveries.find(delivery => delivery.tracking_number === selectedTracking);
return (
<>
<SiteHeader staff />
<main className="rec-admin" id="main-content">
<header className="dashboard-masthead">
  <div className="shell topbar">
    <h1>Delivery dashboard</h1>
    <div className="actions">
      <a className="link-button quiet" href="/" target="_blank" rel="noreferrer">View tracking page</a>
      <button className="quiet" type="button" onClick={signOut}>Sign out</button>
    </div>
  </div>
</header>
<div className="shell dashboard-content">
<dl className="stats" aria-label="Delivery totals">
  {[
    { label: "Total deliveries", count: activeDeliveries.length },
    { label: "Awaiting collection", count: activeDeliveries.filter(delivery => delivery.status === "Booked").length },
    { label: "On the road", count: activeDeliveries.filter(delivery => ["Collected", "In Transit"].includes(delivery.status)).length },
    { label: "Delivered", count: activeDeliveries.filter(delivery => delivery.status === "Delivered").length },
  ].map(({ label, count }) => (
    <div className="stat" key={label}><dt>{label}</dt><dd>{count}</dd></div>
  ))}
</dl>
<nav className="tabs" aria-label="Dashboard sections">
<button type="button" aria-pressed={activePanel === "deliveries"} onClick={()=>setActivePanel("deliveries")}>Deliveries</button>
<button type="button" aria-pressed={activePanel === "add"} onClick={()=>setActivePanel("add")}>+ New delivery</button>
<button type="button" aria-pressed={activePanel === "update"} onClick={()=>setActivePanel("update")}>Update delivery</button>
</nav>
{message && <div className="notice" role="status" aria-live="polite">{message}</div>}
{copyFallback && <label className="copy-fallback">Copy this text<textarea readOnly value={copyFallback} onFocus={e=>e.target.select()} /></label>}
{createdTracking && <section className="notice" aria-label="New delivery tracking link"><h3>{createdTracking} — ready to share</h3><p className="hint">Copy the link or customer message into your booking confirmation. The link opens this delivery automatically.</p><div className="actions"><button type="button" onClick={()=>copyTracking(createdTracking)}>Copy tracking link</button><button type="button" onClick={()=>copyTracking(createdTracking,true)}>Copy customer message</button><a className="link-button quiet" href={trackingLink(createdTracking)} target="_blank" rel="noopener noreferrer">Open customer tracking</a><button type="button" className="quiet" onClick={()=>setCreatedTracking("")}>Dismiss</button></div></section>}
<section hidden={activePanel !== "add"} className="panel">
<div className="section-head"><div><h2>New delivery</h2><p className="muted">Add the job details. A tracking number is created automatically.</p></div></div>
<form onSubmit={addDelivery}>
<div className="fields">
<label>Customer name <input type="text" autoComplete="name" placeholder="Name or business" value={customerName} onChange={e=>setCustomerName(e.target.value)} /></label>
<label>Phone number <input type="tel" autoComplete="tel" placeholder="Customer contact number" value={customerPhone} onChange={e=>setCustomerPhone(e.target.value)} /></label>
<label>Email address <input type="email" autoComplete="email" placeholder="Customer email address" value={customerEmail} onChange={e=>setCustomerEmail(e.target.value)} /></label>
<label>Estimated delivery <input type="datetime-local" value={estimatedDelivery} onChange={e=>setEstimatedDelivery(e.target.value)} /></label>
<label>Collection address <small>Required</small><textarea required placeholder="Address and postcode" value={collectionAddress} onChange={e=>setCollectionAddress(e.target.value)} /></label>
<label>Delivery address <small>Required</small><textarea required placeholder="Address and postcode" value={deliveryAddress} onChange={e=>setDeliveryAddress(e.target.value)} /></label>
<label className="wide">Delivery notes <textarea placeholder="Access details, item information or special instructions" value={deliveryNotes} onChange={e=>setDeliveryNotes(e.target.value)} /></label>
</div>
<div className="form-foot"><p className="hint">Only collection and delivery addresses are required.</p><button className="primary" type="submit" disabled={loading}>{loading ? "Saving..." : "Create delivery"}</button></div>
</form>
</section>
<section id="update-delivery" hidden={activePanel !== "update"} className="panel update">
<div className="section-head"><div><h2>Update delivery</h2><p className="muted">Record progress and proof of delivery.</p></div><button type="button" className="quiet" onClick={()=>setActivePanel("deliveries")}>Back to deliveries</button></div>
{!selectedTracking ? <div className="empty"><h3>Choose a delivery first</h3><p className="muted">Find the job in your delivery list, then select Update delivery.</p><button type="button" onClick={()=>setActivePanel("deliveries")}>Find a delivery</button></div> :
<form onSubmit={updateDelivery}>
<div className="job-top"><h3>{selectedTracking}</h3><span className="badge" data-status={selectedDelivery?.status}>{selectedDelivery?.status}</span></div>
{selectedDelivery && <p className="muted selected-customer">{selectedDelivery.customer_name || "Customer not specified"}<br />{selectedDelivery.delivery_address}</p>}
<div className="fields">
<label className="wide">Delivery status<select value={status} onChange={e=>setStatus(e.target.value)}>{statuses.map(item=><option key={item} value={item}>{item}</option>)}</select></label>
{status === "Delivered" && <>
<label className="wide">Received by <small>Required to mark the delivery as complete</small><input type="text" required placeholder="Name of the person receiving the delivery" value={receivedBy} onChange={e=>setReceivedBy(e.target.value)} /></label>
<label className="wide">Proof of delivery photo <small>Optional — take a photo or choose an image</small><input type="file" accept="image/*" capture="environment" onChange={e=>setPodFile(e.target.files?.[0] || null)} /></label>
{existingPod && <div className="wide"><p className="muted">Existing proof of delivery</p><img className="proof" src={existingPod} alt="Existing proof of delivery" /></div>}
</>}
</div>
<div className="form-foot"><p className="hint">Saved changes appear on the customer tracking page.</p><button className="primary" type="submit" disabled={loading}>{loading ? "Updating..." : "Save delivery update"}</button></div>
</form>}
</section>
<section hidden={activePanel !== "deliveries"}>
<div className="section-head"><div><h2>{showDeleted ? "Deleted jobs" : "Your deliveries"}</h2><p className="muted">Find a job and keep its progress up to date.</p></div><button type="button" className="primary" onClick={()=>setActivePanel("add")}>+ New delivery</button></div>
<div className="filters"><label>Search deliveries<input type="search" placeholder="Tracking number, customer or address" value={search} onChange={e=>setSearch(e.target.value)} /></label><label>Status<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>{["All","Active",...statuses].map(item=><option key={item} value={item}>{item === "All" ? "All statuses" : item === "Active" ? "Active deliveries" : item}</option>)}</select></label></div>
<div className="delivery-list-controls">
  <p className="hint">{visibleDeliveries.length} of {listedDeliveries.length} {showDeleted ? "deleted jobs" : "deliveries"}</p>
  <button type="button" className="quiet" disabled={loading} onClick={()=>{setShowDeleted(!showDeleted);setSearch("");setStatusFilter("All");}}>{showDeleted ? "Back to active jobs" : "Deleted jobs"}</button>
</div>
{visibleDeliveries.length === 0 ? <div className="empty"><h3>{showDeleted ? "No deleted jobs found" : listedDeliveries.length ? "No matching deliveries" : "No deliveries yet"}</h3><p className="muted">{showDeleted ? "Jobs you delete will appear here and can be restored." : listedDeliveries.length ? "Try another search or choose a different status." : "Create your first delivery to get started."}</p><button type="button" onClick={()=>{if(deliveries.length){setSearch("");setStatusFilter("All");}else{setActivePanel("add");}}}>{deliveries.length ? "Clear filters" : "Create a delivery"}</button></div> :
<div className="jobs">{visibleDeliveries.map(delivery=><article className={"job" + (selectedTracking === delivery.tracking_number ? " selected" : "")} key={delivery.id || delivery.tracking_number}>
<div className="job-top"><h3>{delivery.tracking_number}</h3><span className="badge" data-status={delivery.status}>{delivery.status || "Booked"}</span></div>
<p className="muted">{delivery.customer_name || "Customer not specified"}</p>
<dl className="route"><div><dt>Collection</dt><dd>{delivery.collection_address}</dd></div><div><dt>Delivery</dt><dd>{delivery.delivery_address}</dd></div></dl>
{delivery.estimated_delivery && <p className="hint">Estimated: {new Date(delivery.estimated_delivery).toLocaleString("en-GB")}</p>}
{delivery.customer_phone && <p className="hint">Phone: <a href={"tel:"+delivery.customer_phone}>{delivery.customer_phone}</a></p>}
{delivery.customer_email && <p className="hint">Email: <a href={"mailto:"+delivery.customer_email}>{delivery.customer_email}</a></p>}
{delivery.delivery_notes && <p className="hint">Notes: {delivery.delivery_notes}</p>}
{delivery.received_by && <p className="hint">Received by {delivery.received_by}</p>}
{delivery.pod_photo && <p className="hint">Proof of delivery available</p>}
<div className="actions">{delivery.deleted_at ? <button type="button" disabled={loading} onClick={()=>changeDeletedState(delivery,true)}>Restore job</button> : <><button type="button" className="primary" disabled={loading} onClick={()=>selectDelivery(delivery)}>Update delivery</button><button type="button" onClick={()=>copyTracking(delivery.tracking_number)}>Copy tracking link</button><button type="button" onClick={()=>copyTracking(delivery.tracking_number,true)}>Copy customer message</button><a className="link-button quiet" href={trackingLink(delivery.tracking_number)} target="_blank" rel="noopener noreferrer">Open customer tracking</a><button type="button" className="quiet danger" disabled={loading} onClick={()=>changeDeletedState(delivery)}>Delete job</button></>}</div>
</article>)}</div>}
</section>
</div>
</main>
<SiteFooter staff />
</>
);
}
