import React, { useState, useEffect, useCallback } from "react";
import {
    Calendar, Clock, User, ClipboardList, AlertTriangle, CheckCircle2,
    Sparkles, RefreshCw, ChevronRight, HeartPulse, ArrowLeft, Phone, Mail,
    ShieldAlert, Pill, X
} from "lucide-react";

const FONT_LINK = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap";

const TOKENS = {
    ink: "#173C36",
    inkSoft: "#3E5A54",
    bg: "#EEF3EE",
    paper: "#FFFFFF",
    line: "#D7E2D8",
    clay: "#B5654A",
    clayDark: "#9B5540",
    amber: "#B9812A",
    amberBg: "#FBF1DE",
    text: "#1E2622",
    textMute: "#63706A",
};

function PulseDivider({ color = TOKENS.line, height = 28 }) {
    return (
        <svg viewBox="0 0 400 28" width="100%" height={height} preserveAspectRatio="none" style={{ display: "block" }}>
            <polyline
                points="0,14 130,14 145,4 158,24 172,14 400,14"
                fill="none"
                stroke={color}
                strokeWidth="1.5"
                strokeLinejoin="round"
                strokeLinecap="round"
            />
        </svg>
    );
}

function generateSlots(existing) {
    const taken = new Set(existing.map((a) => `${a.date}|${a.time}`));
    const times = ["9:00 AM", "11:30 AM", "2:00 PM"];
    const days = [];
    let cursor = new Date();
    cursor.setHours(0, 0, 0, 0);
    cursor.setDate(cursor.getDate() + 1);
    while (days.length < 6) {
        const dow = cursor.getDay();
        if (dow !== 0 && dow !== 6) {
            const label = cursor.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
            const iso = cursor.toISOString().slice(0, 10);
            const slots = times.filter((t) => !taken.has(`${iso}|${t}`));
            days.push({ iso, label, slots });
        }
        cursor = new Date(cursor.getTime() + 86400000);
    }
    return days;
}

const emptyIntake = {
    name: "", dob: "", phone: "", email: "",
    reason: "", symptoms: "", medications: "", allergies: "", insurance: "",
};

const SAMPLE_APPOINTMENTS = [
    {
        id: "sample-001", date: "2026-07-06", dateLabel: "Mon, Jul 6", time: "9:00 AM",
        intake: { name: "Priya Nair", dob: "1991-04-12", phone: "555-0132", email: "priya.nair@example.com", reason: "Annual physical", symptoms: "None, just due for my yearly checkup.", medications: "Multivitamin", allergies: "None known", insurance: "BlueSky Health, member ID BSK-88213" },
        summary: {
            summary: "Priya is booked for a routine annual physical. No current symptoms reported. Takes a daily multivitamin, no known allergies. Insurance information provided in full.",
            missingFields: [], flags: [],
            nextActions: ["No follow-up needed — form is complete, proceed to visit"],
            reminderDraft: "",
        },
        completedActions: [0], createdAt: "2026-07-01T14:22:00.000Z",
    },
    {
        id: "sample-002", date: "2026-07-06", dateLabel: "Mon, Jul 6", time: "11:30 AM",
        intake: { name: "Marcus Webb", dob: "1978-09-30", phone: "", email: "", reason: "Recurring lower back pain", symptoms: "Dull ache in lower back for about two weeks, worse after sitting a long time.", medications: "Ibuprofen as needed", allergies: "Penicillin", insurance: "Meridian Care" },
        summary: {
            summary: "Marcus is requesting an appointment for lower back pain present for roughly two weeks. He takes ibuprofen as needed and has a penicillin allergy on file. No phone number or email was provided, so the office currently has no way to reach him before the visit.",
            missingFields: ["phone", "email"],
            flags: ["No contact method on file — confirm a phone number or email before the visit date"],
            nextActions: [
                "Call the number from a prior visit record, if one exists, to get a current phone number",
                "Ask at check-in for an email or phone number to keep on file",
                "Flag the chart so the front desk knows contact info is missing",
            ],
            reminderDraft: "Hi Marcus, this is Willowmere Clinic. We don't have a phone number or email on file for your upcoming visit. Could you reply or call the office at your earliest convenience with the best way to reach you? Thank you!",
        },
        completedActions: [], createdAt: "2026-07-01T16:05:00.000Z",
    },
    {
        id: "sample-003", date: "2026-07-07", dateLabel: "Tue, Jul 7", time: "2:00 PM",
        intake: { name: "Aiko Tanaka", dob: "2003-01-08", phone: "555-0187", email: "aiko.t@example.com", reason: "Follow-up on medication refill", symptoms: "", medications: "Sertraline 50mg", allergies: "", insurance: "" },
        summary: null, completedActions: [], createdAt: "2026-07-02T09:41:00.000Z",
    },
    {
        id: "sample-004", date: "2026-07-07", dateLabel: "Tue, Jul 7", time: "9:00 AM",
        intake: { name: "Dorothy Chen", dob: "1952-11-19", phone: "555-0144", email: "d.chen@example.com", reason: "Persistent cough, requesting to be seen as soon as possible", symptoms: "Dry cough for over a week, mild shortness of breath climbing stairs.", medications: "Lisinopril, Metformin", allergies: "Sulfa drugs", insurance: "Golden State Senior Plan, ID GSS-004471" },
        summary: {
            summary: "Dorothy is requesting to be seen soon for a dry cough lasting over a week, with mild shortness of breath on exertion. She takes lisinopril and metformin and has a sulfa drug allergy. Insurance details are complete.",
            missingFields: [],
            flags: ["Patient explicitly requested an urgent/soonest-available appointment — confirm current slot still meets that request"],
            nextActions: [
                "Confirm with Dorothy whether the booked slot meets her request to be seen soon, or offer an earlier opening if one exists",
                "No additional paperwork needed — form is complete",
            ],
            reminderDraft: "",
        },
        completedActions: [], createdAt: "2026-07-02T11:15:00.000Z",
    },
    {
        id: "sample-005", date: "2026-07-08", dateLabel: "Wed, Jul 8", time: "11:30 AM",
        intake: { name: "", dob: "1999-06-02", phone: "555-0199", email: "", reason: "General checkup", symptoms: "Feeling tired lately.", medications: "", allergies: "", insurance: "" },
        summary: null, completedActions: [], createdAt: "2026-07-03T10:02:00.000Z",
    },
];

async function requestSummary(intake) {
    const system = [
        "You are an administrative intake assistant at a medical clinic front desk.",
        "Your only job is to summarize a patient's intake form for staff scheduling and triage logistics, and to flag missing or incomplete fields.",
        "You must NEVER diagnose, interpret symptoms medically, assess severity, or suggest treatments, medications, tests, or next clinical steps.",
        "Simply reorganize and clarify what the patient wrote, in plain administrative language, without adding medical judgment.",
        "Beyond summarizing, tell staff exactly what to do next so they can act immediately without re-reading the form.",
        "Respond with ONLY valid JSON, no markdown fences, matching exactly this shape:",
        '{"summary": string, "missingFields": string[], "flags": string[], "nextActions": string[], "reminderDraft": string}',
        "missingFields: required fields left blank or clearly incomplete (from: name, dob, phone, reason, symptoms, medications, allergies, insurance).",
        "flags: purely administrative/logistical notices staff should double-check (e.g. contact info looks incomplete, form fields contradict each other, patient requested urgent scheduling). Never include clinical assessments in flags.",
        "nextActions: 2-5 concrete, specific administrative actions for front-desk staff, each starting with a verb (e.g. 'Call patient to confirm a reachable phone number', 'Send insurance verification request before the visit', 'No follow-up needed — form is complete, proceed to visit'). Every item must be purely logistical: scheduling, contacting the patient, paperwork, or confirming details. Never include clinical instructions, triage priority based on symptoms, or anything a clinician should decide.",
        "reminderDraft: a short, friendly message (2-4 sentences, suitable for SMS or email) addressed directly to the patient by first name, to send ONLY if something is missing or needs confirming. It should plainly state what's missing or needs confirming and how to respond (e.g. call the office, reply to the message). If nothing is missing and no flags exist, set reminderDraft to an empty string. Never mention symptoms, medical content, or anything clinical in this message — it is purely a logistics/paperwork reminder.",
    ].join(" ");

    const user = `Patient intake form fields (submitted verbatim by patient):\n${JSON.stringify(intake, null, 2)}`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model: "claude-sonnet-4-6",
            max_tokens: 1000,
            system,
            messages: [{ role: "user", content: user }],
        }),
    });
    const data = await response.json();
    const textBlock = (data.content || []).find((b) => b.type === "text");
    if (!textBlock) throw new Error("No response text");
    const cleaned = textBlock.text.replace(/```json|```/g, "").trim();
    return JSON.parse(cleaned);
}

export default function App() {
    const [tab, setTab] = useState("book");
    const [appointments, setAppointments] = useState([]);
    const [loaded, setLoaded] = useState(false);
    const [selectedSlot, setSelectedSlot] = useState(null);
    const [form, setForm] = useState(emptyIntake);
    const [confirmed, setConfirmed] = useState(null);
    const [activeId, setActiveId] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(false);
    const [summaryError, setSummaryError] = useState(null);

    const loadAppointments = useCallback(async () => {
        try {
            const res = await window.storage.get("appointments", true);
            const list = res ? JSON.parse(res.value) : [];
            setAppointments(list);
        } catch {
            setAppointments([]);
        }
        setLoaded(true);
    }, []);

    useEffect(() => { loadAppointments(); }, [loadAppointments]);

    const persist = async (list) => {
        setAppointments(list);
        try { await window.storage.set("appointments", JSON.stringify(list), true); } catch { }
    };

    const days = generateSlots(appointments);

    const submitBooking = async (e) => {
        e.preventDefault();
        if (!form.name || !form.dob || !form.phone || !form.reason) return;
        const appt = {
            id: `${selectedSlot.iso}-${selectedSlot.time}-${Date.now()}`.replace(/\s/g, ""),
            date: selectedSlot.iso,
            dateLabel: selectedSlot.label,
            time: selectedSlot.time,
            intake: { ...form },
            summary: null,
            completedActions: [],
            createdAt: new Date().toISOString(),
        };
        const next = [...appointments, appt];
        await persist(next);
        setConfirmed(appt);
        setSelectedSlot(null);
        setForm(emptyIntake);
    };

    const generateSummary = async (id) => {
        setSummaryLoading(true);
        setSummaryError(null);
        try {
            const appt = appointments.find((a) => a.id === id);
            const result = await requestSummary(appt.intake);
            const next = appointments.map((a) => a.id === id ? { ...a, summary: result } : a);
            await persist(next);
        } catch (err) {
            setSummaryError("Could not generate a summary just now. Try again.");
        }
        setSummaryLoading(false);
    };

    const loadSample = async () => {
        await persist(SAMPLE_APPOINTMENTS);
    };

    const toggleAction = async (id, index) => {
        const next = appointments.map((a) => {
            if (a.id !== id) return a;
            const done = new Set(a.completedActions || []);
            done.has(index) ? done.delete(index) : done.add(index);
            return { ...a, completedActions: Array.from(done) };
        });
        await persist(next);
    };

    const active = appointments.find((a) => a.id === activeId) || null;
    const sorted = [...appointments].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    return (
        <div style={{
            fontFamily: "Inter, sans-serif",
            background: TOKENS.bg,
            color: TOKENS.text,
            minHeight: "600px",
            borderRadius: "16px",
            overflow: "hidden",
            border: `1px solid ${TOKENS.line}`,
        }}>
            <style>{`
        @import url('${FONT_LINK}');
        .cai-display { font-family: 'Fraunces', serif; }
        .cai-mono { font-family: 'IBM Plex Mono', monospace; }
        .cai-tab { transition: all .15s ease; }
        .cai-field { width:100%; box-sizing:border-box; padding:10px 12px; border-radius:8px; border:1px solid ${TOKENS.line}; font-family:'Inter',sans-serif; font-size:14px; background:${TOKENS.paper}; color:${TOKENS.text}; }
        .cai-field:focus { outline:2px solid ${TOKENS.clay}; outline-offset:1px; border-color:${TOKENS.clay}; }
        .cai-btn { cursor:pointer; border:none; font-family:'Inter',sans-serif; font-weight:600; transition:transform .1s ease, opacity .15s ease; }
        .cai-btn:hover { opacity:0.9; }
        .cai-btn:active { transform: scale(0.98); }
        .cai-slot:hover { border-color:${TOKENS.clay} !important; background:#FBF3EF !important; }
        .cai-row:hover { background:#F6F8F6 !important; }
        @media (prefers-reduced-motion: reduce) { .cai-tab, .cai-btn { transition:none; } }
        @keyframes cai-spin-kf { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .cai-spin { animation: cai-spin-kf 0.9s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .cai-spin { animation: none; } }
      `}</style>

            {/* Header */}
            <div style={{ background: TOKENS.ink, color: "#F3F6F2", padding: "22px 28px 0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "18px" }}>
                    <HeartPulse size={22} color={TOKENS.clay} strokeWidth={2.2} />
                    <span className="cai-display" style={{ fontSize: "21px", fontWeight: 600, letterSpacing: "0.2px" }}>
                        Willowmere Clinic
                    </span>
                    <span className="cai-mono" style={{ fontSize: "11px", opacity: 0.6, marginLeft: "4px" }}>
                        appointments &amp; intake
                    </span>
                </div>
                <div style={{ display: "flex", gap: "4px" }}>
                    {[
                        { id: "book", label: "Book Appointment", icon: Calendar },
                        { id: "staff", label: "Staff Dashboard", icon: ClipboardList },
                    ].map((t) => (
                        <button
                            key={t.id}
                            className="cai-tab"
                            onClick={() => { setTab(t.id); setConfirmed(null); }}
                            style={{
                                display: "flex", alignItems: "center", gap: "7px",
                                padding: "10px 18px", borderRadius: "10px 10px 0 0",
                                background: tab === t.id ? TOKENS.bg : "transparent",
                                color: tab === t.id ? TOKENS.ink : "#C9D6CD",
                                border: "none", fontFamily: "Inter, sans-serif", fontSize: "13.5px", fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            <t.icon size={15} />
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>
            <PulseDivider color={TOKENS.clay} height={22} />

            <div style={{ padding: "26px 28px 32px" }}>
                {tab === "book" && (
                    <BookingView
                        days={days}
                        selectedSlot={selectedSlot}
                        setSelectedSlot={setSelectedSlot}
                        form={form}
                        setForm={setForm}
                        onSubmit={submitBooking}
                        confirmed={confirmed}
                        onBookAnother={() => setConfirmed(null)}
                    />
                )}
                {tab === "staff" && (
                    <StaffView
                        loaded={loaded}
                        sorted={sorted}
                        activeId={activeId}
                        setActiveId={setActiveId}
                        active={active}
                        onGenerate={generateSummary}
                        onToggleAction={toggleAction}
                        onLoadSample={loadSample}
                        summaryLoading={summaryLoading}
                        summaryError={summaryError}
                    />
                )}
            </div>
        </div>
    );
}

function BookingView({ days, selectedSlot, setSelectedSlot, form, setForm, onSubmit, confirmed, onBookAnother }) {
    if (confirmed) {
        const preVisit = [
            "Bring a photo ID and your insurance card",
            "Arrive 15 minutes before your slot to finish any paperwork",
            !confirmed.intake.email && "Add an email at the front desk so we can send you reminders",
            "Bring a current list of medications, or the bottles themselves",
        ].filter(Boolean);
        return (
            <div style={{ maxWidth: "460px", margin: "20px auto", textAlign: "center", padding: "34px 24px", background: TOKENS.paper, borderRadius: "14px", border: `1px solid ${TOKENS.line}` }}>
                <CheckCircle2 size={34} color={TOKENS.ink} style={{ marginBottom: "12px" }} />
                <div className="cai-display" style={{ fontSize: "20px", fontWeight: 600, marginBottom: "6px" }}>You're booked</div>
                <div style={{ color: TOKENS.textMute, fontSize: "14px", marginBottom: "20px" }}>
                    {confirmed.dateLabel} at {confirmed.time}. The front desk has your intake details on file.
                </div>
                <div style={{ textAlign: "left", background: TOKENS.bg, borderRadius: "10px", padding: "14px 16px", marginBottom: "20px" }}>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: TOKENS.inkSoft, marginBottom: "8px", letterSpacing: "0.02em" }}>
                        BEFORE YOUR VISIT
                    </div>
                    <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", lineHeight: 1.6 }}>
                        {preVisit.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                </div>
                <button className="cai-btn" onClick={onBookAnother} style={{ padding: "10px 20px", borderRadius: "8px", background: TOKENS.ink, color: "#fff", fontSize: "13.5px" }}>
                    Book another appointment
                </button>
            </div>
        );
    }

    if (selectedSlot) {
        return (
            <div style={{ maxWidth: "520px", margin: "0 auto" }}>
                <button onClick={() => setSelectedSlot(null)} className="cai-btn" style={{ background: "none", display: "flex", alignItems: "center", gap: "6px", color: TOKENS.inkSoft, fontSize: "13px", padding: 0, marginBottom: "14px" }}>
                    <ArrowLeft size={14} /> Choose a different time
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                    <Clock size={16} color={TOKENS.clay} />
                    <span className="cai-mono" style={{ fontSize: "13px", color: TOKENS.inkSoft }}>{selectedSlot.label} · {selectedSlot.time}</span>
                </div>
                <div className="cai-display" style={{ fontSize: "22px", fontWeight: 600, marginBottom: "16px" }}>Intake form</div>
                <form onSubmit={onSubmit} style={{ display: "grid", gap: "12px" }}>
                    <Field label="Full name" required value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                        <Field label="Date of birth" required type="date" value={form.dob} onChange={(v) => setForm({ ...form, dob: v })} />
                        <Field label="Phone" required type="tel" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                    </div>
                    <Field label="Email" type="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
                    <Field label="Reason for visit" required value={form.reason} onChange={(v) => setForm({ ...form, reason: v })} />
                    <Field label="Symptoms (in your own words)" textarea value={form.symptoms} onChange={(v) => setForm({ ...form, symptoms: v })} />
                    <Field label="Current medications" textarea value={form.medications} onChange={(v) => setForm({ ...form, medications: v })} />
                    <Field label="Allergies" value={form.allergies} onChange={(v) => setForm({ ...form, allergies: v })} />
                    <Field label="Insurance provider" value={form.insurance} onChange={(v) => setForm({ ...form, insurance: v })} />
                    <button type="submit" className="cai-btn" style={{ marginTop: "6px", padding: "12px", borderRadius: "8px", background: TOKENS.clay, color: "#fff", fontSize: "14px" }}>
                        Confirm appointment
                    </button>
                </form>
            </div>
        );
    }

    return (
        <div>
            <div className="cai-display" style={{ fontSize: "20px", fontWeight: 600, marginBottom: "2px" }}>Choose a time</div>
            <div style={{ color: TOKENS.textMute, fontSize: "13.5px", marginBottom: "18px" }}>Weekday slots, next six business days.</div>
            <div style={{ display: "grid", gap: "14px" }}>
                {days.map((d) => (
                    <div key={d.iso} style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
                        <div className="cai-mono" style={{ width: "120px", fontSize: "12.5px", color: TOKENS.inkSoft, flexShrink: 0 }}>{d.label}</div>
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            {d.slots.length === 0 && <span style={{ fontSize: "12.5px", color: TOKENS.textMute }}>Fully booked</span>}
                            {d.slots.map((t) => (
                                <button key={t} className="cai-slot cai-btn" onClick={() => setSelectedSlot({ iso: d.iso, label: d.label, time: t })}
                                    style={{ padding: "8px 14px", borderRadius: "8px", border: `1px solid ${TOKENS.line}`, background: TOKENS.paper, fontSize: "13px", color: TOKENS.text }}>
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Field({ label, value, onChange, required, type = "text", textarea }) {
    return (
        <label style={{ display: "block", fontSize: "12.5px", color: TOKENS.inkSoft, fontWeight: 500 }}>
            {label}{required && <span style={{ color: TOKENS.clay }}> *</span>}
            {textarea ? (
                <textarea className="cai-field" rows={3} value={value} onChange={(e) => onChange(e.target.value)} style={{ marginTop: "5px", resize: "vertical" }} />
            ) : (
                <input className="cai-field" type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} style={{ marginTop: "5px" }} />
            )}
        </label>
    );
}

function StaffView({ loaded, sorted, activeId, setActiveId, active, onGenerate, onToggleAction, onLoadSample, summaryLoading, summaryError }) {
    if (!loaded) return <div style={{ color: TOKENS.textMute, fontSize: "14px" }}>Loading appointments…</div>;

    return (
        <div style={{ display: "grid", gridTemplateColumns: active ? "300px 1fr" : "1fr", gap: "20px" }}>
            <div>
                <div className="cai-display" style={{ fontSize: "20px", fontWeight: 600, marginBottom: "2px" }}>Upcoming appointments</div>
                <div style={{ color: TOKENS.textMute, fontSize: "13.5px", marginBottom: "16px" }}>{sorted.length} booked</div>
                {sorted.length === 0 && (
                    <div style={{ fontSize: "13.5px", color: TOKENS.textMute, background: TOKENS.paper, padding: "16px", borderRadius: "10px", border: `1px solid ${TOKENS.line}` }}>
                        <div style={{ marginBottom: "10px" }}>No appointments yet. Booked patients will show up here.</div>
                        <button onClick={onLoadSample} className="cai-btn" style={{ padding: "8px 14px", borderRadius: "7px", background: TOKENS.ink, color: "#fff", fontSize: "12.5px" }}>
                            Load sample data
                        </button>
                    </div>
                )}
                <div style={{ display: "grid", gap: "8px" }}>
                    {sorted.map((a) => (
                        <button key={a.id} onClick={() => setActiveId(a.id)} className="cai-row cai-btn"
                            style={{
                                textAlign: "left", padding: "12px 14px", borderRadius: "10px",
                                border: `1px solid ${a.id === activeId ? TOKENS.clay : TOKENS.line}`,
                                background: a.id === activeId ? "#FBF3EF" : TOKENS.paper,
                                display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%",
                            }}>
                            <div>
                                <div style={{ fontSize: "13.5px", fontWeight: 600 }}>{a.intake.name || "Unnamed patient"}</div>
                                <div className="cai-mono" style={{ fontSize: "11.5px", color: TOKENS.textMute }}>{a.dateLabel} · {a.time}</div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                {a.summary?.nextActions?.length > 0 && (() => {
                                    const open = a.summary.nextActions.length - (a.completedActions?.length || 0);
                                    return open > 0 ? (
                                        <span className="cai-mono" style={{ fontSize: "10.5px", color: TOKENS.clay, background: "#FBF3EF", padding: "2px 7px", borderRadius: "999px" }}>
                                            {open} to do
                                        </span>
                                    ) : null;
                                })()}
                                {a.summary && a.summary.flags?.length > 0 && <AlertTriangle size={13} color={TOKENS.amber} />}
                                {a.summary ? <CheckCircle2 size={13} color={TOKENS.ink} /> : <span className="cai-mono" style={{ fontSize: "10.5px", color: TOKENS.textMute }}>new</span>}
                                <ChevronRight size={14} color={TOKENS.textMute} />
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {active && (
                <DetailPanel
                    appt={active}
                    onClose={() => setActiveId(null)}
                    onGenerate={() => onGenerate(active.id)}
                    onToggleAction={(i) => onToggleAction(active.id, i)}
                    loading={summaryLoading}
                    error={summaryError}
                />
            )}
        </div>
    );
}

function DetailPanel({ appt, onClose, onGenerate, onToggleAction, loading, error }) {
    const { intake, summary } = appt;
    const completed = new Set(appt.completedActions || []);
    return (
        <div style={{ background: TOKENS.paper, borderRadius: "12px", border: `1px solid ${TOKENS.line}`, padding: "20px 22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "14px" }}>
                <div>
                    <div className="cai-display" style={{ fontSize: "19px", fontWeight: 600 }}>{intake.name || "Unnamed patient"}</div>
                    <div className="cai-mono" style={{ fontSize: "12px", color: TOKENS.textMute }}>{appt.dateLabel} · {appt.time}</div>
                </div>
                <button onClick={onClose} className="cai-btn" style={{ background: "none", padding: "4px" }}><X size={18} color={TOKENS.textMute} /></button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "18px" }}>
                <InfoRow icon={User} label="DOB" value={intake.dob} />
                <InfoRow icon={Phone} label="Phone" value={intake.phone} />
                <InfoRow icon={Mail} label="Email" value={intake.email} />
                <InfoRow icon={ClipboardList} label="Reason" value={intake.reason} />
                <InfoRow icon={Pill} label="Medications" value={intake.medications} />
                <InfoRow icon={ShieldAlert} label="Allergies" value={intake.allergies} />
            </div>
            {intake.symptoms && (
                <div style={{ marginBottom: "18px" }}>
                    <div style={{ fontSize: "11.5px", fontWeight: 600, color: TOKENS.inkSoft, marginBottom: "4px" }}>SYMPTOMS (PATIENT'S OWN WORDS)</div>
                    <div style={{ fontSize: "13.5px", background: TOKENS.bg, padding: "10px 12px", borderRadius: "8px" }}>{intake.symptoms}</div>
                </div>
            )}

            <PulseDivider color={TOKENS.line} height={16} />

            <div style={{ marginTop: "14px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                    <div className="cai-display" style={{ fontSize: "15.5px", fontWeight: 600, display: "flex", alignItems: "center", gap: "6px" }}>
                        <Sparkles size={15} color={TOKENS.clay} /> AI intake summary
                    </div>
                    <button onClick={onGenerate} disabled={loading} className="cai-btn"
                        style={{ display: "flex", alignItems: "center", gap: "6px", padding: "7px 12px", borderRadius: "7px", background: TOKENS.ink, color: "#fff", fontSize: "12px" }}>
                        <RefreshCw size={12} className={loading ? "cai-spin" : ""} />
                        {summary ? "Regenerate" : "Generate summary"}
                    </button>
                </div>

                {loading && <div style={{ fontSize: "13px", color: TOKENS.textMute }}>Summarizing intake…</div>}
                {error && <div style={{ fontSize: "13px", color: TOKENS.clayDark }}>{error}</div>}

                {summary && !loading && (
                    <div>
                        <div style={{ fontSize: "13.5px", lineHeight: 1.55, marginBottom: "14px" }}>{summary.summary}</div>

                        {summary.nextActions?.length > 0 && (
                            <div style={{ marginBottom: "16px", background: TOKENS.bg, borderRadius: "10px", padding: "12px 14px" }}>
                                <div style={{ fontSize: "11px", fontWeight: 600, color: TOKENS.inkSoft, marginBottom: "8px", letterSpacing: "0.02em" }}>
                                    NEXT STEPS — DO THIS NOW
                                </div>
                                <div style={{ display: "grid", gap: "6px" }}>
                                    {summary.nextActions.map((action, i) => (
                                        <label key={i} className="cai-btn" style={{ display: "flex", alignItems: "flex-start", gap: "8px", fontSize: "13px", cursor: "pointer" }}>
                                            <input
                                                type="checkbox"
                                                checked={completed.has(i)}
                                                onChange={() => onToggleAction(i)}
                                                style={{ marginTop: "3px", accentColor: TOKENS.clay, cursor: "pointer" }}
                                            />
                                            <span style={{ textDecoration: completed.has(i) ? "line-through" : "none", color: completed.has(i) ? TOKENS.textMute : TOKENS.text }}>
                                                {action}
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        )}

                        {summary.reminderDraft && (
                            <div style={{ marginBottom: "16px" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                                    <div style={{ fontSize: "11px", fontWeight: 600, color: TOKENS.inkSoft, letterSpacing: "0.02em" }}>
                                        FOLLOW-UP REMINDER DRAFT
                                    </div>
                                    <button
                                        className="cai-btn"
                                        onClick={() => navigator.clipboard?.writeText(summary.reminderDraft)}
                                        style={{ fontSize: "11px", background: "none", color: TOKENS.clay, padding: "2px 4px" }}
                                    >
                                        Copy
                                    </button>
                                </div>
                                <div style={{ fontSize: "13px", lineHeight: 1.5, background: TOKENS.paper, border: `1px dashed ${TOKENS.line}`, borderRadius: "8px", padding: "10px 12px", fontStyle: "italic", color: TOKENS.text }}>
                                    {summary.reminderDraft}
                                </div>
                                <div style={{ fontSize: "10.5px", color: TOKENS.textMute, marginTop: "4px" }}>
                                    Drafted for staff to review, edit, and send — not sent automatically.
                                </div>
                            </div>
                        )}

                        {summary.missingFields?.length > 0 && (
                            <div style={{ marginBottom: "10px" }}>
                                <div style={{ fontSize: "11px", fontWeight: 600, color: TOKENS.inkSoft, marginBottom: "5px" }}>MISSING INFORMATION</div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                                    {summary.missingFields.map((f, i) => (
                                        <span key={i} style={{ fontSize: "12px", background: TOKENS.amberBg, color: TOKENS.amber, padding: "3px 9px", borderRadius: "999px", fontWeight: 500 }}>{f}</span>
                                    ))}
                                </div>
                            </div>
                        )}
                        {summary.flags?.length > 0 && (
                            <div style={{ marginBottom: "10px" }}>
                                <div style={{ fontSize: "11px", fontWeight: 600, color: TOKENS.inkSoft, marginBottom: "5px" }}>FOR STAFF TO DOUBLE-CHECK</div>
                                <ul style={{ margin: 0, paddingLeft: "18px", fontSize: "12.5px", color: TOKENS.text }}>
                                    {summary.flags.map((f, i) => <li key={i} style={{ marginBottom: "3px" }}>{f}</li>)}
                                </ul>
                            </div>
                        )}
                        <div style={{ fontSize: "11px", color: TOKENS.textMute, marginTop: "12px", borderTop: `1px solid ${TOKENS.line}`, paddingTop: "10px" }}>
                            Administrative summary only. Not a diagnosis and not treatment guidance — clinical judgment is made by clinicians during the visit.
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

function InfoRow({ icon: Icon, label, value }) {
    return (
        <div style={{ display: "flex", gap: "8px", alignItems: "flex-start" }}>
            <Icon size={13} color={TOKENS.textMute} style={{ marginTop: "2px", flexShrink: 0 }} />
            <div>
                <div style={{ fontSize: "10.5px", color: TOKENS.textMute, textTransform: "uppercase", letterSpacing: "0.03em" }}>{label}</div>
                <div style={{ fontSize: "13px" }}>{value || "—"}</div>
            </div>
        </div>
    );
}
