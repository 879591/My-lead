"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";

type Status = "new" | "contacted" | "replied" | "not_interested" | "converted";
type Lead = {
  id: string;
  name: string;
  category: string;
  city: string;
  address: string | null;
  phone: string | null;
  website: string | null;
  maps_url: string | null;
  rating: number | null;
  reviews: number | null;
  score: number;
  temperature: "hot" | "warm" | "cold";
  reasons: string[];
  draft: string | null;
  status: Status;
  source?: "places" | "manual";
};
type LeadPayload = {
  name: string;
  category: string;
  city: string;
  address: string | null;
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviews: number | null;
  status: Status;
  draft: string | null;
};

function LeadForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: Lead;
  onSave: (input: LeadPayload) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}) {
  const [values, setValues] = useState({
    name: initial?.name ?? "",
    category: initial?.category ?? "",
    city: initial?.city ?? "",
    address: initial?.address ?? "",
    phone: initial?.phone ?? "",
    website: initial?.website ?? "",
    rating: initial?.rating?.toString() ?? "",
    reviews: initial?.reviews?.toString() ?? "",
    status: initial?.status ?? "new" as Status,
    draft: initial?.draft ?? "",
  });
  const set = (key: keyof typeof values, value: string) => setValues((current) => ({ ...current, [key]: value }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void onSave({
      ...values,
      address: values.address.trim() || null,
      phone: values.phone.trim() || null,
      website: values.website.trim() || null,
      rating: values.rating === "" ? null : Number(values.rating),
      reviews: values.reviews === "" ? null : Number(values.reviews),
      status: values.status as Status,
      draft: values.draft.trim() || null,
    });
  }

  return (
    <form className="lead-form" onSubmit={submit}>
      <h3>{initial ? "Lead update karein" : "Naya lead manually add karein"}</h3>
      <div className="form-grid">
        <label>Business name<input required maxLength={180} value={values.name} onChange={(event) => set("name", event.target.value)} /></label>
        <label>Business type<input required maxLength={80} value={values.category} onChange={(event) => set("category", event.target.value)} /></label>
        <label>City<input required maxLength={120} value={values.city} onChange={(event) => set("city", event.target.value)} /></label>
        <label>Phone<input maxLength={50} value={values.phone} onChange={(event) => set("phone", event.target.value)} /></label>
        <label>Website<input type="url" maxLength={500} placeholder="https://..." value={values.website} onChange={(event) => set("website", event.target.value)} /></label>
        <label>Address<input maxLength={300} value={values.address} onChange={(event) => set("address", event.target.value)} /></label>
        <label>Rating (0–5)<input type="number" min="0" max="5" step="0.1" value={values.rating} onChange={(event) => set("rating", event.target.value)} /></label>
        <label>Review count<input type="number" min="0" step="1" value={values.reviews} onChange={(event) => set("reviews", event.target.value)} /></label>
        <label>Status<select value={values.status} onChange={(event) => set("status", event.target.value)}>{Object.entries(STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      <label className="draft-label">WhatsApp draft (bhejne se pehle review karein)
        <textarea maxLength={3000} rows={4} value={values.draft} onChange={(event) => set("draft", event.target.value)} />
      </label>
      <div className="form-actions">
        <button className="primary-button" disabled={saving}>{saving ? "Save ho raha hai..." : "Save lead"}</button>
        <button className="text-button" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

const STATUS_LABELS: Record<Status, string> = {
  new: "Naya",
  contacted: "Contact kiya",
  replied: "Reply aaya",
  not_interested: "Interested nahi",
  converted: "Client bana",
};

function whatsappLink(lead: Lead, draft = lead.draft) {
  if (!lead.phone) return null;
  let phone = lead.phone.replace(/\D/g, "");
  if (phone.length === 10) phone = `91${phone}`;
  if (!draft) return null;
  return `https://wa.me/${phone}?text=${encodeURIComponent(draft)}`;
}

export default function Home() {
  const [key, setKey] = useState("");
  const [savedKey, setSavedKey] = useState("");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [temperatureFilter, setTemperatureFilter] = useState<"all" | Lead["temperature"]>("all");
  const [query, setQuery] = useState("");
  const [hunting, setHunting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addingLead, setAddingLead] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [draftEdits, setDraftEdits] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const loadLeads = useCallback(async (dashboardKey: string) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/leads", {
        headers: { "x-dashboard-key": dashboardKey },
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Leads load nahi hue");
      setLeads(result.leads);
      setSavedKey(dashboardKey);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Kuch gadbad hui");
      setSavedKey("");
      window.sessionStorage.removeItem("lead-dashboard-key");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = window.sessionStorage.getItem("lead-dashboard-key");
    if (!stored) return;
    let active = true;
    fetch("/api/leads", {
      headers: { "x-dashboard-key": stored },
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Leads load nahi hue");
        if (!active) return;
        setLeads(result.leads);
        setKey(stored);
        setSavedKey(stored);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        window.sessionStorage.removeItem("lead-dashboard-key");
        setError(reason instanceof Error ? reason.message : "Leads load nahi hue");
      });
    return () => { active = false; };
  }, []);

  async function updateStatus(leadId: string, status: Status) {
    try {
      const response = await fetch(`/api/leads/${encodeURIComponent(leadId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-dashboard-key": savedKey },
        body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Status update nahi hua");
      setLeads((current) => current.map((lead) => lead.id === leadId ? result.lead : lead));
      setError("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Status update nahi hua");
    }
  }

  async function saveLead(input: LeadPayload, leadId?: string) {
    setSaving(true);
    setError("");
    try {
      const response = await fetch(leadId ? `/api/leads/${encodeURIComponent(leadId)}` : "/api/leads", {
        method: leadId ? "PATCH" : "POST",
        headers: { "content-type": "application/json", "x-dashboard-key": savedKey },
        body: JSON.stringify(input),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Lead save nahi hua");
      setLeads((current) => leadId
        ? current.map((lead) => lead.id === leadId ? result.lead : lead)
        : [result.lead, ...current]);
      setAddingLead(false);
      setEditingLead(null);
      setNotice(leadId ? "Lead update ho gaya." : "Naya lead add ho gaya.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Lead save nahi hua");
    } finally {
      setSaving(false);
    }
  }

  async function deleteLead(lead: Lead) {
    if (!window.confirm(`"${lead.name}" ko delete karna hai?`)) return;
    try {
      const response = await fetch(`/api/leads/${encodeURIComponent(lead.id)}`, {
        method: "DELETE",
        headers: { "x-dashboard-key": savedKey },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Lead delete nahi hua");
      setLeads((current) => current.filter((entry) => entry.id !== lead.id));
      setNotice("Lead delete ho gaya.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Lead delete nahi hua");
    }
  }

  async function saveDraft(leadId: string) {
    const draft = draftEdits[leadId] ?? leads.find((lead) => lead.id === leadId)?.draft ?? "";
    try {
      const response = await fetch(`/api/leads/${encodeURIComponent(leadId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json", "x-dashboard-key": savedKey },
        body: JSON.stringify({ draft }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Draft save nahi hua");
      setLeads((current) => current.map((lead) => lead.id === leadId ? result.lead : lead));
      setDraftEdits((current) => ({ ...current, [leadId]: result.lead.draft ?? "" }));
      setNotice("WhatsApp draft save ho gaya.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Draft save nahi hua");
    }
  }

  async function runHunt() {
    setHunting(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/hunt/manual", {
        method: "POST",
        headers: { "x-dashboard-key": savedKey },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Lead search nahi chali");
      await loadLeads(savedKey);
      setNotice(`Search complete — ${result.added} naye leads, ${result.drafted} WhatsApp drafts.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Lead search nahi chali");
    } finally {
      setHunting(false);
    }
  }

  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.sessionStorage.setItem("lead-dashboard-key", key);
    void loadLeads(key);
  }

  function signOut() {
    window.sessionStorage.removeItem("lead-dashboard-key");
    setSavedKey("");
    setKey("");
    setLeads([]);
  }

  const visibleLeads = useMemo(
    () => leads.filter((lead) => {
      const normalizedQuery = query.trim().toLowerCase();
      const matchesQuery = !normalizedQuery || [
        lead.name, lead.category, lead.city, lead.phone ?? "", lead.website ?? "",
      ].some((value) => value.toLowerCase().includes(normalizedQuery));
      return matchesQuery &&
        (filter === "all" || lead.status === filter) &&
        (temperatureFilter === "all" || lead.temperature === temperatureFilter);
    }),
    [filter, leads, query, temperatureFilter],
  );
  const hotCount = leads.filter((lead) => lead.temperature === "hot").length;
  const contactedCount = leads.filter((lead) => lead.status === "contacted" || lead.status === "replied").length;

  if (!savedKey) {
    return (
      <main className="login-shell">
        <form className="login-card" onSubmit={signIn}>
          <div className="brand-mark">LS</div>
          <p className="eyebrow">LEAD SAATHI</p>
          <h1>Apne naye clients dhoondhiye.</h1>
          <p className="muted">Dashboard key daal kar aapke business leads dekhein.</p>
          <label htmlFor="dashboard-key">Dashboard key</label>
          <input
            id="dashboard-key"
            autoComplete="current-password"
            type="password"
            value={key}
            onChange={(event) => setKey(event.target.value)}
            required
          />
          {error && <p className="error">{error}</p>}
          <button className="primary-button" disabled={loading}>
            {loading ? "Check ho raha hai..." : "Dashboard kholo"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="dashboard">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Lead Saathi home">
          <span className="brand-mark small">LS</span>
          <span>Lead Saathi</span>
        </a>
        <button className="text-button" onClick={signOut}>Sign out</button>
      </header>

      <section className="hero">
        <div>
          <p className="eyebrow">AAPKA SALES DESK</p>
          <h1>Namaste <span aria-hidden="true">✦</span></h1>
          <p className="muted">Naye local businesses dekhiye aur WhatsApp par baat shuru kijiye.</p>
        </div>
        <div className="hero-actions">
          <button className="refresh-button" onClick={() => void runHunt()} disabled={hunting || loading}>
            {hunting ? "Naye leads dhoondh raha hai..." : "⌕ &nbsp; Naye leads dhoondhein"}
          </button>
          <button className="secondary-button" onClick={() => { setAddingLead(true); setEditingLead(null); }}>
            + Lead add karein
          </button>
          <button className="text-button" onClick={() => void loadLeads(savedKey)} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </section>

      {error && <p className="error notice">{error}</p>}
      {notice && <p className="success notice">{notice}</p>}
      {addingLead && <LeadForm onSave={(input) => saveLead(input)} onCancel={() => setAddingLead(false)} saving={saving} />}
      {editingLead && (
        <LeadForm
          key={editingLead.id}
          initial={editingLead}
          onSave={(input) => saveLead(input, editingLead.id)}
          onCancel={() => setEditingLead(null)}
          saving={saving}
        />
      )}

      <section className="stats" aria-label="Lead summary">
        <article className="stat-card">
          <span>Total leads</span><strong>{leads.length}</strong><small>Business opportunities</small>
        </article>
        <article className="stat-card">
          <span>Hot leads</span><strong>{hotCount}</strong><small>Sabse pehle inhe contact karein</small>
        </article>
        <article className="stat-card">
          <span>Warm leads</span><strong>{leads.filter((lead) => lead.temperature === "warm").length}</strong><small>Follow-up ke liye achhe prospects</small>
        </article>
        <article className="stat-card">
          <span>Cold leads</span><strong>{leads.filter((lead) => lead.temperature === "cold").length}</strong><small>Kam priority, details verify karein</small>
        </article>
        <article className="stat-card">
          <span>Follow-up</span><strong>{contactedCount}</strong><small>Contact ya reply ho chuka</small>
        </article>
      </section>

      <section className="lead-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Aapke prospects</p>
            <h2>Business leads <span className="count">{visibleLeads.length}</span></h2>
          </div>
        </div>
        <div className="lead-filters">
          <label className="search-field">
            <span aria-hidden="true">⌕</span>
            <span className="sr-only">Leads search karein</span>
            <input placeholder="Naam, type, city, phone search..." value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label className="filter-label">
            <span className="sr-only">Status ke hisaab se filter karein</span>
            <select value={filter} onChange={(event) => setFilter(event.target.value as "all" | Status)}>
              <option value="all">Sabhi status</option>
              {Object.entries(STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <label className="filter-label">
            <span className="sr-only">Lead temperature ke hisaab se filter karein</span>
            <select value={temperatureFilter} onChange={(event) => setTemperatureFilter(event.target.value as "all" | Lead["temperature"])}>
              <option value="all">Sabhi priority</option>
              <option value="hot">Hot</option>
              <option value="warm">Warm</option>
              <option value="cold">Cold</option>
            </select>
          </label>
        </div>

        {visibleLeads.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">⌕</div>
            <h3>{leads.length ? "Is filter me lead nahi hai" : "Leads abhi nahi mili"}</h3>
            <p className="muted">
              {leads.length ? "Search ya filters badal kar dekhein." : "Naye leads dhoondhein ya manually add karein."}
            </p>
          </div>
        ) : (
          <div className="lead-list">
            {visibleLeads.map((lead) => {
              const draft = draftEdits[lead.id] ?? lead.draft ?? "";
              const chatLink = whatsappLink(lead, draft);
              return (
                <article className="lead-card" key={lead.id}>
                  <div className="lead-main">
                    <div className={`temperature ${lead.temperature}`}>
                      {lead.temperature.toUpperCase()} LEAD
                    </div>
                    <h3>{lead.name} <span className="score-pill">{lead.score}/100</span></h3>
                    <p className="lead-meta">{lead.category} <span>·</span> {lead.city}</p>
                    <div className="lead-details">
                      {lead.phone && <span>☎ {lead.phone}</span>}
                      {lead.rating && <span>★ {lead.rating} ({lead.reviews ?? 0} reviews)</span>}
                      {lead.website && <a href={lead.website} target="_blank" rel="noreferrer">Website ↗</a>}
                      {lead.maps_url && <a href={lead.maps_url} target="_blank" rel="noreferrer">Maps ↗</a>}
                    </div>
                    <p className="reasons">{lead.reasons.join(" · ")}</p>
                    <details className="draft-editor">
                      <summary>WhatsApp draft review / edit</summary>
                      <textarea
                        rows={4}
                        maxLength={3000}
                        value={draft}
                        onChange={(event) => setDraftEdits((current) => ({ ...current, [lead.id]: event.target.value }))}
                        placeholder="Apna message draft yahan likhein..."
                      />
                      <button className="secondary-button" onClick={() => void saveDraft(lead.id)}>Draft save karein</button>
                    </details>
                  </div>
                  <div className="lead-actions">
                    <label className="sr-only" htmlFor={`status-${lead.id}`}>Lead status</label>
                    <select
                      id={`status-${lead.id}`}
                      value={lead.status}
                      onChange={(event) => void updateStatus(lead.id, event.target.value as Status)}
                    >
                      {Object.entries(STATUS_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                    {chatLink ? (
                      <a className="whatsapp-button" href={chatLink} target="_blank" rel="noreferrer">
                        WhatsApp kholkar review karein ↗
                      </a>
                    ) : (
                      <span className="no-contact">Phone number add karein aur draft likhein</span>
                    )}
                    <button className="secondary-button" onClick={() => { setEditingLead(lead); setAddingLead(false); }}>Edit lead</button>
                    <button className="delete-button" onClick={() => void deleteLead(lead)}>Delete</button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      <footer>Message aap review karke bhejte hain — koi automatic WhatsApp message nahi jaata.</footer>
    </main>
  );
}
