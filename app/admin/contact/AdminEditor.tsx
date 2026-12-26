"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  category: string;
  interest: string | null;
  experience: string | null;
  message: string | null;
  status: string;
  created_at: string;
  [key: string]: any;
};

const SECTIONS = [
  { name: "All Messages", icon: "▤", key: "all" },
  { name: "General Enquiries", icon: "✉", key: "general" },
  { name: "Sponsorship", icon: "◇", key: "sponsorship" },
  { name: "Join Our Team", icon: "♙", key: "team" },
  { name: "Partnerships", icon: "⇄", key: "partnership" },
  { name: "Public Entity", icon: "▣", key: "public" },
  { name: "Media & Press", icon: "◉", key: "media" },
  { name: "Volunteering", icon: "♡", key: "volunteering" },
];

const STATUS_OPTIONS = ["New", "Reviewing", "Completed"];

function normalize(value: string) {
  return value.toLowerCase().trim();
}

function matchesCategory(category: string, key: string) {
  const value = normalize(category);

  switch (key) {
    case "general":
      return value.includes("general");

    case "sponsorship":
      return value.includes("sponsor");

    case "team":
      return value.includes("join") || value.includes("team");

    case "partnership":
      return value.includes("partner");

    case "public":
      return value.includes("public");

    case "media":
      return value.includes("media") || value.includes("press");

    case "volunteering":
      return value.includes("volunteer");

    default:
      return true;
  }
}

export default function AdminEditor({ email }: { email: string }) {
  const supabase = useMemo(() => createClient(), []);

  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [activeSection, setActiveSection] = useState("all");

  const [selected, setSelected] = useState<Enquiry | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  // Inline email reply state
  const [replySubject, setReplySubject] = useState("");
  const [replyMessage, setReplyMessage] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [senderOptions, setSenderOptions] = useState<string[]>([]);
  const [selectedSender, setSelectedSender] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSenderOptions() {
      try {
        const response = await fetch("/api/contact/reply", {
          method: "GET",
          cache: "no-store",
          headers: { Accept: "application/json" },
        });
        const raw = await response.text();
        let result: any = {};
        try {
          result = raw ? JSON.parse(raw) : {};
        } catch {
          throw new Error(
            `Sender list API returned a non-JSON response (HTTP ${response.status}). Check that the file is saved at app/api/contact/reply/route.ts and restart the server.`
          );
        }
        if (!response.ok) throw new Error(result.error || `Unable to load sender addresses (HTTP ${response.status}).`);
        if (!cancelled) {
          const options = Array.isArray(result.senders) ? result.senders : [];
          setSenderOptions(options);
          setSelectedSender((current) => current || options[0] || "");
        }
      } catch (error) {
        console.error("Sender address loading failed:", error);
        if (!cancelled) setMessage(error instanceof Error ? error.message : "Unable to load sender addresses.");
      }
    }

    void loadSenderOptions();
    return () => { cancelled = true; };
  }, []);

  const loadEnquiries = useCallback(async () => {
    setRefreshing(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("contact_enquiries")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Contact enquiries load failed:", {
          message: error.message,
          code: error.code,
          details: error.details,
          hint: error.hint,
        });

        setMessage(
          `Unable to load messages: ${error.message}${
            error.code ? ` (Code: ${error.code})` : ""
          }`
        );
        return;
      }

      setEnquiries((data ?? []) as Enquiry[]);
    } catch (error) {
      console.error("Unexpected contact enquiries error:", error);
      setMessage(
        error instanceof Error
          ? `Unable to load messages: ${error.message}`
          : "Unable to load messages. An unexpected error occurred."
      );
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void loadEnquiries();
  }, [loadEnquiries]);

  // Live inbox updates with a polling fallback.
  // If Supabase Realtime is not enabled for this table, the inbox still refreshes automatically.
  useEffect(() => {
    let disposed = false;
    let fallbackTimer: ReturnType<typeof setInterval> | undefined;
    let fallbackStarted = false;

    const syncEnquiries = async () => {
      if (disposed || document.visibilityState === "hidden") return;

      const { data, error } = await supabase
        .from("contact_enquiries")
        .select("*")
        .order("created_at", { ascending: false });

      if (disposed) return;

      if (error) {
        console.error("Contact inbox background sync failed:", error.message);
        return;
      }

      setEnquiries((current) => {
        const latest = (data ?? []) as Enquiry[];
        // Keep the server as the source of truth while avoiding unnecessary state updates.
        if (JSON.stringify(current) === JSON.stringify(latest)) return current;
        return latest;
      });

      setSelected((current) => {
        if (!current) return current;
        return ((data ?? []) as Enquiry[]).find((item) => item.id === current.id) ?? null;
      });
    };

    const startFallbackPolling = () => {
      if (disposed || fallbackStarted) return;
      fallbackStarted = true;
      console.warn(
        "Supabase Realtime is unavailable. Contact inbox is using automatic refresh instead."
      );
      void syncEnquiries();
      fallbackTimer = setInterval(() => {
        void syncEnquiries();
      }, 15000);
    };

    const channel = supabase
      .channel("skyline-contact-enquiries-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "contact_enquiries",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const incoming = payload.new as Enquiry;
            setEnquiries((current) => {
              if (current.some((item) => item.id === incoming.id)) return current;
              return [incoming, ...current].sort(
                (a, b) =>
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime()
              );
            });
            return;
          }

          if (payload.eventType === "UPDATE") {
            const updated = payload.new as Enquiry;
            setEnquiries((current) =>
              current.map((item) =>
                item.id === updated.id ? { ...item, ...updated } : item
              )
            );
            setSelected((current) =>
              current?.id === updated.id ? { ...current, ...updated } : current
            );
            return;
          }

          if (payload.eventType === "DELETE") {
            const removed = payload.old as Partial<Enquiry>;
            if (removed.id) {
              setEnquiries((current) =>
                current.filter((item) => item.id !== removed.id)
              );
              setSelected((current) =>
                current?.id === removed.id ? null : current
              );
            } else {
              // DELETE payloads may omit the primary key unless REPLICA IDENTITY FULL is set.
              void syncEnquiries();
            }
          }
        }
      )
      .subscribe((status, error) => {
        if (status === "SUBSCRIBED") {
          if (fallbackTimer) {
            clearInterval(fallbackTimer);
            fallbackTimer = undefined;
          }
          fallbackStarted = false;
          console.info("Skyline Racing live contact inbox connected.");
          return;
        }

        if (
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT" ||
          status === "CLOSED"
        ) {
          console.warn("Live contact inbox connection:", status, error ?? "");
          startFallbackPolling();
        }
      });

    // Start a fallback if the initial Realtime handshake never completes.
    const connectionTimeout = setTimeout(startFallbackPolling, 8000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void syncEnquiries();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      disposed = true;
      clearTimeout(connectionTimeout);
      if (fallbackTimer) clearInterval(fallbackTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    if (selected) {
      setReplySubject(`Re: ${selected.category || "Your enquiry to Skyline Racing"}`);
      setReplyMessage("");
    }
  }, [selected?.id]);

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    SECTIONS.forEach((section) => {
      counts[section.key] =
        section.key === "all"
          ? enquiries.length
          : enquiries.filter((item) =>
              matchesCategory(item.category || "", section.key)
            ).length;
    });

    return counts;
  }, [enquiries]);

  const newCount = enquiries.filter(
    (item) => (item.status || "New") === "New"
  ).length;

  const reviewingCount = enquiries.filter(
    (item) => item.status === "Reviewing"
  ).length;

  const completedCount = enquiries.filter(
    (item) => item.status === "Completed"
  ).length;

  const filteredEnquiries = useMemo(() => {
    return enquiries.filter((item) => {
      const categoryMatch = matchesCategory(
        item.category || "",
        activeSection
      );

      const statusMatch =
        statusFilter === "All" ||
        (item.status || "New") === statusFilter;

      const query = normalize(search);

      const searchMatch =
        !query ||
        [
          item.name,
          item.email,
          item.phone,
          item.category,
          item.interest,
          item.message,
        ]
          .filter(Boolean)
          .some((value) => normalize(String(value)).includes(query));

      return categoryMatch && statusMatch && searchMatch;
    });
  }, [enquiries, activeSection, statusFilter, search]);

  async function updateStatus(id: string, status: string) {
    if (!supabase) return;

    const { error } = await supabase
      .from("contact_enquiries")
      .update({ status })
      .eq("id", id);

    if (error) {
      console.error(error);
      setMessage(`Unable to update message status: ${error.message}`);
      return;
    }

    setEnquiries((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, status } : item
      )
    );

    setSelected((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );

    setMessage("Message status updated successfully.");
  }

  async function sendReply() {
    if (!selected) return;

    if (!replySubject.trim() || !replyMessage.trim()) {
      setMessage("Please enter both a subject and a reply message.");
      return;
    }

    setSendingReply(true);
    setMessage("");

    try {
      const response = await fetch("/api/contact/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enquiryId: selected.id,
          subject: replySubject.trim(),
          message: replyMessage.trim(),
          from: selectedSender,
        }),
      });

      const raw = await response.text();
      let result: any = {};
      try {
        result = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error(
          `Reply API returned a non-JSON response (HTTP ${response.status}). Check app/api/contact/reply/route.ts and restart the server.`
        );
      }

      if (!response.ok || !result.success) {
        throw new Error(result.error || `Unable to send reply (HTTP ${response.status}).`);
      }

      // Update the UI immediately after the API confirms the database update.
      // No page reload or manual inbox refresh is needed.
      if (result.statusUpdated === true) {
        setEnquiries((current) =>
          current.map((item) =>
            item.id === selected.id ? { ...item, status: "Completed" } : item
          )
        );
        setSelected((current) =>
          current?.id === selected.id
            ? { ...current, status: "Completed" }
            : current
        );
      }

      setMessage(result.message || `Reply sent to ${selected.email}.`);
      setReplyMessage("");
    } catch (error) {
      console.error("Contact reply failed:", error);
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to send reply. Please try again."
      );
    } finally {
      setSendingReply(false);
    }
  }

  async function deleteEnquiry(id: string) {
    if (!supabase) return;

    const confirmed = window.confirm(
      "Permanently delete this message?"
    );

    if (!confirmed) return;

    setDeleting(id);

    const { error } = await supabase
      .from("contact_enquiries")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      setMessage(`Unable to delete this message: ${error.message}`);
      setDeleting(null);
      return;
    }

    setEnquiries((previous) =>
      previous.filter((item) => item.id !== id)
    );

    setSelected(null);
    setDeleting(null);
    setMessage("Message deleted successfully.");
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function getInitial(name: string) {
    return name?.trim()?.charAt(0)?.toUpperCase() || "?";
  }

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="loader" />
        <span>LOADING COMMUNICATIONS</span>

        <style>{`
          .loading-screen {
            min-height:100vh;
            background:#070b09;
            display:grid;
            place-content:center;
            justify-items:center;
            gap:20px;
            color:#20ff55;
            font:800 10px Arial;
            letter-spacing:3px;
          }
          .loader {
            width:40px;
            height:40px;
            border:2px solid #193421;
            border-top-color:#20ff55;
            border-radius:50%;
            animation:spin .8s linear infinite;
          }
          @keyframes spin {
            to {transform:rotate(360deg)}
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="contact-admin">

      {/* SAME FULL-PAGE GREEN BACKGROUND AS THE PUBLIC ABOUT PAGE */}
      <div className="green-background" aria-hidden="true">
        <span className="background-mark">SR</span>
        <span className="background-label">SKYLINE RACING</span>
      </div>

      {/* HEADER */}

      <header className="topbar">

        <div className="brand">
          <div className="logo">SR</div>

          <div>
            <strong>SKYLINE RACING</strong>
            <span>COMMUNICATION CENTER</span>
          </div>
        </div>

        <div className="top-actions">

          <div className="admin-profile">
            <span className="online-dot" />
            <div>
              <strong>ADMINISTRATOR</strong>
              <small>{email}</small>
            </div>
          </div>

          <button
            className="refresh"
            onClick={() => void loadEnquiries()}
            disabled={refreshing}
          >
            ↻ {refreshing ? "LOADING" : "REFRESH"}
          </button>

          <a href="/admin" className="back">
            DASHBOARD ↗
          </a>

        </div>

      </header>

      {/* MAIN */}

      <div className="dashboard">

        {/* HEADING */}

        <div className="heading">

          <div>
            <span className="eyebrow">
              SKYLINE RACING / ADMINISTRATION
            </span>

            <h1>
              Communication
              <span> Centre.</span>
            </h1>

            <p>
              Manage sponsorship proposals, team applications,
              partnerships and incoming enquiries.
            </p>
          </div>

          <div className="inbox-indicator">
            <span />
            INBOX SYSTEM ACTIVE
          </div>

        </div>

        {/* STATS */}

        <div className="stats">

          <article className="stat">
            <span>TOTAL MESSAGES</span>
            <strong>{enquiries.length}</strong>
            <small>All received submissions</small>
          </article>

          <article className="stat">
            <span>NEW MESSAGES</span>
            <strong className="green">{newCount}</strong>
            <small>Awaiting your attention</small>
          </article>

          <article className="stat">
            <span>UNDER REVIEW</span>
            <strong>{reviewingCount}</strong>
            <small>Currently being reviewed</small>
          </article>

          <article className="stat">
            <span>COMPLETED</span>
            <strong>{completedCount}</strong>
            <small>Successfully processed</small>
          </article>

        </div>

        {/* CATEGORY NAVIGATION */}

        <section className="inbox-section">

          <div className="section-heading">

            <div>
              <span className="eyebrow">INCOMING COMMUNICATION</span>
              <h2>Message Categories</h2>
              <p>
                Select a category to view the messages received.
              </p>
            </div>

            <span className="total-indicator">
              {enquiries.length} TOTAL
            </span>

          </div>

          <nav className="category-nav">

            {SECTIONS.map((section) => (

              <button
                key={section.key}
                onClick={() => {
                  setActiveSection(section.key);
                  setSelected(null);
                  setStatusFilter("All");
                }}
                className={
                  activeSection === section.key
                    ? "category-tab active"
                    : "category-tab"
                }
              >

                <span className="category-icon">
                  {section.icon}
                </span>

                <span className="category-name">
                  {section.name}
                </span>

                <span className="category-count">
                  {sectionCounts[section.key]}
                </span>

              </button>

            ))}

          </nav>

          {/* MESSAGE WORKSPACE */}

          <div className="message-workspace">

            <div className="message-toolbar">

              <div>
                <span className="eyebrow">SELECTED CATEGORY</span>

                <h2>
                  {SECTIONS.find(
                    (item) => item.key === activeSection
                  )?.name}
                </h2>

                <p>
                  {filteredEnquiries.length} messages found
                </p>
              </div>

              <div className="toolbar-controls">

                <div className="search-box">
                  <span>⌕</span>

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search messages..."
                  />

                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All statuses</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status}>{status}</option>
                  ))}
                </select>

              </div>

            </div>

            {/* MESSAGES */}

            <div className="messages-list">

              {filteredEnquiries.length === 0 ? (

                <div className="empty">

                  <div className="empty-icon">✉</div>

                  <h3>No messages found</h3>

                  <p>
                    Messages received in this category will
                    appear here automatically.
                  </p>

                </div>

              ) : (

                filteredEnquiries.map((item) => (

                  <button
                    key={item.id}
                    className={
                      selected?.id === item.id
                        ? "message-card selected"
                        : "message-card"
                    }
                    onClick={() => setSelected(item)}
                  >

                    <div className="avatar">
                      {getInitial(item.name)}
                    </div>

                    <div className="message-info">

                      <div className="message-top">

                        <h3>{item.name}</h3>

                        <span
                          className={`status ${(
                            item.status || "New"
                          ).toLowerCase()}`}
                        >
                          {item.status || "New"}
                        </span>

                      </div>

                      <p>{item.email}</p>

                      <div className="message-meta">

                        <span>{item.category}</span>

                        <span>
                          {formatDate(item.created_at)}
                        </span>

                      </div>

                    </div>

                    <span className="message-arrow">↗</span>

                  </button>

                ))

              )}

            </div>

          </div>

        </section>

      </div>

      {/* MESSAGE DETAILS */}

      {selected && (

        <div
          className="detail-overlay"
          onClick={() => setSelected(null)}
        >

          <section
            className="detail-panel"
            onClick={(e) => e.stopPropagation()}
          >

            <header className="detail-header">

              <div>
                <span className="eyebrow">
                  MESSAGE / FULL DETAILS
                </span>

                <h2>Submission Details</h2>
              </div>

              <button
                className="close"
                onClick={() => setSelected(null)}
              >
                ×
              </button>

            </header>

            {/* PERSON */}

            <div className="person-card">

              <div className="person-avatar">
                {getInitial(selected.name)}
              </div>

              <div>
                <h3>{selected.name}</h3>
                <p>{selected.category}</p>
              </div>

            </div>

            {/* INFORMATION */}

            <div className="detail-grid">

              <div className="detail-item">
                <span>EMAIL ADDRESS</span>
                <strong>{selected.email || "Not provided"}</strong>
              </div>

              <div className="detail-item">
                <span>PHONE NUMBER</span>
                <strong>{selected.phone || "Not provided"}</strong>
              </div>

              <div className="detail-item">
                <span>ENQUIRY CATEGORY</span>
                <strong>{selected.category || "General Enquiry"}</strong>
              </div>

              <div className="detail-item">
                <span>AREA OF INTEREST</span>
                <strong>{selected.interest || "Not provided"}</strong>
              </div>

              <div className="detail-item">
                <span>BACKGROUND / EXPERIENCE</span>
                <strong>{selected.experience || "Not provided"}</strong>
              </div>

              <div className="detail-item">
                <span>RECEIVED ON</span>
                <strong>{formatDate(selected.created_at)}</strong>
              </div>

            </div>

            {/* MESSAGE */}

            <div className="actual-message">

              <div className="message-label">
                <span>✉</span>
                MESSAGE FROM SENDER
              </div>

              <p>
                {selected.message || "No message was provided."}
              </p>

            </div>

            {/* REPLY DIRECTLY FROM THE ADMIN WEBSITE */}

            <div className="reply-section">
              <div className="message-label">
                <span>↗</span>
                REPLY TO {selected.email}
              </div>

              <label htmlFor="reply-sender">SEND FROM</label>
              <select
                id="reply-sender"
                value={selectedSender}
                onChange={(event) => setSelectedSender(event.target.value)}
                disabled={sendingReply || senderOptions.length === 0}
              >
                {senderOptions.length === 0 ? (
                  <option value="">No registered administrator email addresses found</option>
                ) : senderOptions.map((sender) => (
                  <option key={sender} value={sender}>{sender}</option>
                ))}
              </select>

              <label htmlFor="reply-subject">EMAIL SUBJECT</label>
              <input
                id="reply-subject"
                type="text"
                value={replySubject}
                onChange={(event) => setReplySubject(event.target.value)}
                maxLength={200}
                placeholder="Enter email subject"
              />

              <label htmlFor="reply-message">YOUR REPLY</label>
              <textarea
                id="reply-message"
                value={replyMessage}
                onChange={(event) => setReplyMessage(event.target.value)}
                maxLength={20000}
                rows={7}
                placeholder="Write your reply here..."
              />

              <button
                type="button"
                className="send-reply"
                onClick={() => void sendReply()}
                disabled={sendingReply || !selectedSender || !replySubject.trim() || !replyMessage.trim()}
              >
                {sendingReply ? "SENDING REPLY..." : "SEND REPLY ↗"}
              </button>
              <small>
                This reply is delivered to {selected.email}. The verified Skyline Racing sender appears as the sender; replies are directed to the selected administrator address.
              </small>
            </div>

            {/* STATUS */}

            <div className="status-management">

              <label>UPDATE MESSAGE STATUS</label>

              <select
                value={selected.status || "New"}
                onChange={(e) =>
                  void updateStatus(selected.id, e.target.value)
                }
              >

                {STATUS_OPTIONS.map((status) => (
                  <option key={status}>{status}</option>
                ))}

              </select>

            </div>

            {/* ACTIONS */}

            <div className="detail-actions">

              <button
                className="delete"
                disabled={deleting === selected.id}
                onClick={() => void deleteEnquiry(selected.id)}
              >
                {deleting === selected.id
                  ? "DELETING..."
                  : "DELETE MESSAGE"}
              </button>

            </div>

          </section>

        </div>

      )}

      {/* NOTIFICATION */}

      {message && (

        <div className="notification">
          <span>✓</span>
          {message}

          <button onClick={() => setMessage("")}>×</button>
        </div>

      )}

      {/* DESIGN */}

      <style jsx>{`

        * {
          box-sizing: border-box;
        }

        .contact-admin {
          min-height: 100vh;
          width: 100%;
          position: relative;
          isolation: isolate;
          overflow: hidden;
          background: #050807;
          color: #f5f7f5;
          font-family: Arial, Helvetica, sans-serif;
        }

        /* EXACT BACKGROUND GRADIENT USED ON THE ABOUT PAGE */
        .green-background {
          position: fixed;
          inset: 0;
          z-index: -1;
          overflow: hidden;
          pointer-events: none;
          background:
            linear-gradient(
              135deg,
              transparent 5%,
              rgba(0, 255, 65, 0.08) 17%,
              rgba(0, 255, 65, 0.72) 35%,
              rgba(0, 210, 48, 0.55) 48%,
              rgba(0, 150, 35, 0.25) 62%,
              transparent 82%
            ),
            linear-gradient(
              135deg,
              #050807 0%,
              #07100a 48%,
              #050807 100%
            );
        }

        .background-mark {
          position: absolute;
          right: -3%;
          top: 50%;
          transform: translateY(-50%);
          font-size: clamp(300px, 48vw, 850px);
          line-height: .8;
          font-weight: 950;
          letter-spacing: -50px;
          color: rgba(32, 255, 85, .025);
          user-select: none;
        }

        .background-label {
          position: absolute;
          bottom: 25px;
          right: 40px;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 5px;
          color: rgba(32, 255, 85, .12);
        }

        .topbar {
          position: sticky;
          top: 0;
          z-index: 30;
          height: 76px;
          padding: 0 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: rgba(5,8,7,.82);
          border-bottom: 1px solid rgba(255,255,255,.09);
          backdrop-filter: blur(18px);
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .logo {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          background: #20ff55;
          color: #061008;
          font-size: 19px;
          font-weight: 1000;
          letter-spacing: -2px;
        }

        .brand strong,
        .brand span {
          display: block;
        }

        .brand strong {
          font-size: 12px;
          letter-spacing: 1.5px;
        }

        .brand span {
          margin-top: 5px;
          color: #78877c;
          font-size: 9px;
          letter-spacing: 2px;
        }

        .top-actions {
          display: flex;
          align-items: center;
          gap: 20px;
        }

        .admin-profile {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .admin-profile strong,
        .admin-profile small {
          display: block;
        }

        .admin-profile strong {
          font-size: 9px;
          letter-spacing: 1px;
        }

        .admin-profile small {
          margin-top: 5px;
          color: #819087;
          font-size: 10px;
        }

        .online-dot,
        .inbox-indicator span {
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #20ff55;
          box-shadow: 0 0 12px #20ff55;
        }

        .refresh,
        .back {
          padding: 12px 15px;
          border: 1px solid rgba(255,255,255,.13);
          background: transparent;
          color: #dbe5dd;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
          text-decoration: none;
          cursor: pointer;
        }

        .refresh:hover,
        .back:hover {
          border-color: #20ff55;
          color: #20ff55;
        }

        .dashboard {
          width: min(1450px, 92%);
          margin: auto;
          padding: 65px 0 100px;
        }

        .heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 25px;
          margin-bottom: 45px;
        }

        .eyebrow {
          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .heading h1 {
          margin: 18px 0 12px;
          font-size: clamp(40px,5vw,67px);
          line-height: 1;
          letter-spacing: -3px;
          font-weight: 950;
        }

        .heading h1 span {
          color: #20ff55;
        }

        .heading p {
          max-width: 620px;
          color: #87968c;
          font-size: 13px;
          line-height: 1.8;
        }

        .inbox-indicator {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 13px 17px;
          border: 1px solid rgba(32,255,85,.2);
          color: #b8c9bc;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4,1fr);
          gap: 15px;
          margin-bottom: 65px;
        }

        .stat {
          padding: 25px;
          border: 1px solid rgba(255,255,255,.09);
          background: linear-gradient(145deg,#101914,#0a100c);
        }

        .stat span,
        .stat small {
          display: block;
        }

        .stat span {
          color: #829087;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .stat strong {
          display: block;
          margin: 15px 0 8px;
          font-size: 37px;
          font-weight: 900;
        }

        .stat strong.green {
          color: #20ff55;
        }

        .stat small {
          color: #68766d;
          font-size: 10px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          margin-bottom: 25px;
        }

        .section-heading h2 {
          margin: 10px 0;
          font-size: 25px;
          letter-spacing: -1px;
        }

        .section-heading p {
          margin: 0;
          color: #78877d;
          font-size: 11px;
        }

        .total-indicator {
          padding: 9px 13px;
          border: 1px solid rgba(32,255,85,.2);
          color: #20ff55;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        /* HORIZONTAL CATEGORY BAR */

        .category-nav {
          display: flex;
          gap: 9px;
          overflow-x: auto;
          padding-bottom: 15px;
          scrollbar-width: thin;
          scrollbar-color: #263b2b transparent;
        }

        .category-tab {
          min-width: 150px;
          min-height: 92px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          justify-content: space-between;
          gap: 10px;
          border: 1px solid rgba(255,255,255,.09);
          background: #0c120e;
          color: #aab7ae;
          text-align: left;
          cursor: pointer;
          transition: .2s ease;
        }

        .category-tab:hover {
          border-color: rgba(32,255,85,.4);
        }

        .category-tab.active {
          border-color: #20ff55;
          background: rgba(32,255,85,.08);
          color: white;
          box-shadow: inset 0 -2px #20ff55;
        }

        .category-icon {
          font-size: 18px;
          color: #20ff55;
        }

        .category-name {
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        .category-count {
          position: absolute;
          margin-left: 115px;
          margin-top: 3px;
          color: #20ff55;
          font-size: 10px;
          font-weight: 900;
        }

        /* WORKSPACE */

        .message-workspace {
          margin-top: 15px;
          border: 1px solid rgba(255,255,255,.09);
          background: #0b110d;
        }

        .message-toolbar {
          min-height: 110px;
          padding: 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          border-bottom: 1px solid rgba(255,255,255,.09);
        }

        .message-toolbar h2 {
          margin: 8px 0 5px;
          font-size: 21px;
        }

        .message-toolbar p {
          margin: 0;
          color: #829087;
          font-size: 10px;
        }

        .toolbar-controls {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 0 13px;
          height: 43px;
          border: 1px solid rgba(255,255,255,.12);
          background: #080d0a;
        }

        .search-box span {
          color: #20ff55;
          font-size: 23px;
        }

        .search-box input {
          width: 190px;
          border: 0;
          outline: 0;
          background: transparent;
          color: white;
          font-size: 11px;
        }

        .toolbar-controls select,
        .status-management select {
          height: 43px;
          padding: 0 13px;
          border: 1px solid rgba(255,255,255,.13);
          outline: 0;
          background: #101811;
          color: white;
          font-size: 10px;
        }

        .messages-list {
          padding: 12px 22px 25px;
        }

        .message-card {
          width: 100%;
          display: flex;
          align-items: center;
          gap: 17px;
          padding: 20px 10px;
          border: 0;
          border-bottom: 1px solid rgba(255,255,255,.07);
          background: transparent;
          color: white;
          text-align: left;
          cursor: pointer;
          transition: .2s ease;
        }

        .message-card:hover,
        .message-card.selected {
          background: rgba(32,255,85,.035);
        }

        .avatar,
        .person-avatar {
          width: 47px;
          height: 47px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          background: rgba(32,255,85,.09);
          border: 1px solid rgba(32,255,85,.25);
          color: #20ff55;
          font-size: 19px;
          font-weight: 900;
        }

        .message-info {
          flex: 1;
          min-width: 0;
        }

        .message-top {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .message-top h3 {
          margin: 0;
          font-size: 13px;
        }

        .message-info > p {
          margin: 7px 0;
          color: #819087;
          font-size: 11px;
        }

        .message-meta {
          display: flex;
          flex-wrap: wrap;
          gap: 18px;
          color: #748379;
          font-size: 9px;
        }

        .message-meta span:first-child {
          color: #20ff55;
        }

        .status {
          padding: 5px 9px;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .5px;
          background: rgba(255,255,255,.07);
          color: #c2cec5;
        }

        .status.new {
          background: rgba(32,255,85,.1);
          color: #20ff55;
        }

        .status.reviewing {
          background: rgba(255,185,50,.1);
          color: #ffc66a;
        }

        .status.completed {
          background: rgba(100,160,255,.12);
          color: #8db7ff;
        }

        .message-arrow {
          color: #20ff55;
          font-size: 19px;
        }

        .empty {
          min-height: 270px;
          display: grid;
          place-content: center;
          justify-items: center;
          text-align: center;
        }

        .empty-icon {
          font-size: 38px;
          color: #20ff55;
        }

        .empty h3 {
          margin: 18px 0 5px;
          font-size: 17px;
        }

        .empty p {
          color: #829087;
          font-size: 11px;
        }

        /* DETAILS MODAL */

        .detail-overlay {
          position: fixed;
          inset: 0;
          z-index: 100;
          display: flex;
          justify-content: flex-end;
          background: rgba(0,0,0,.78);
          backdrop-filter: blur(8px);
        }

        .detail-panel {
          width: min(650px,100%);
          height: 100%;
          padding: 35px;
          overflow-y: auto;
          background: #0a110c;
          border-left: 1px solid rgba(32,255,85,.2);
          animation: slideIn .25s ease;
        }

        @keyframes slideIn {
          from { transform: translateX(50px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }

        .detail-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 25px;
          border-bottom: 1px solid rgba(255,255,255,.1);
        }

        .detail-header h2 {
          margin: 12px 0 0;
          font-size: 27px;
        }

        .close {
          width: 38px;
          height: 38px;
          border: 1px solid rgba(255,255,255,.15);
          background: transparent;
          color: white;
          font-size: 25px;
          cursor: pointer;
        }

        .person-card {
          display: flex;
          align-items: center;
          gap: 17px;
          padding: 30px 0;
          border-bottom: 1px solid rgba(255,255,255,.1);
        }

        .person-avatar {
          width: 60px;
          height: 60px;
          font-size: 24px;
        }

        .person-card h3 {
          margin: 0;
          font-size: 20px;
        }

        .person-card p {
          margin: 7px 0 0;
          color: #20ff55;
          font-size: 10px;
        }

        .detail-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 25px 15px;
          padding: 30px 0;
        }

        .detail-item span {
          display: block;
          margin-bottom: 9px;
          color: #74847a;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .detail-item strong {
          display: block;
          color: #e4ece6;
          font-size: 11px;
          line-height: 1.7;
          overflow-wrap: anywhere;
        }

        .actual-message {
          margin: 5px 0 30px;
          padding: 23px;
          border: 1px solid rgba(32,255,85,.18);
          background: rgba(32,255,85,.035);
        }

        .message-label {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .actual-message p {
          margin: 20px 0 0;
          color: #d1dcd4;
          font-size: 13px;
          line-height: 2;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .reply-section {
          display: grid;
          gap: 12px;
          margin: 5px 0 30px;
          padding: 23px;
          border: 1px solid rgba(32,255,85,.2);
          background: rgba(32,255,85,.035);
        }

        .reply-section label {
          margin-top: 5px;
          color: #839188;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .reply-section input,
        .reply-section textarea,
        .reply-section select {
          width: 100%;
          padding: 13px 14px;
          border: 1px solid rgba(255,255,255,.14);
          outline: none;
          background: #080d0a;
          color: #f3f7f3;
          font: 12px Arial, Helvetica, sans-serif;
        }

        .reply-section input:focus,
        .reply-section textarea:focus,
        .reply-section select:focus {
          border-color: #20ff55;
        }

        .reply-section textarea {
          min-height: 150px;
          resize: vertical;
          line-height: 1.7;
        }

        .reply-section .send-reply {
          min-height: 46px;
          padding: 0 18px;
          border: 1px solid #20ff55;
          background: #20ff55;
          color: #061008;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .reply-section .send-reply:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .reply-section small {
          color: #819087;
          font-size: 10px;
          line-height: 1.6;
        }

        .status-management {
          display: grid;
          gap: 12px;
          margin-bottom: 30px;
        }

        .status-management label {
          color: #839188;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .status-management select {
          width: 100%;
        }

        .detail-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          padding-top: 20px;
          border-top: 1px solid rgba(255,255,255,.1);
        }

        .detail-actions a,
        .detail-actions button {
          min-height: 45px;
          display: grid;
          place-items: center;
          padding: 0 18px;
          border: 1px solid #20ff55;
          background: #20ff55;
          color: #061008;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          text-decoration: none;
          cursor: pointer;
        }

        .detail-actions .delete {
          border-color: rgba(255,75,75,.5);
          background: transparent;
          color: #ff7777;
        }

        .notification {
          position: fixed;
          right: 25px;
          bottom: 25px;
          z-index: 200;
          display: flex;
          align-items: center;
          gap: 13px;
          padding: 17px 20px;
          border: 1px solid rgba(32,255,85,.3);
          background: #101b13;
          color: white;
          font-size: 11px;
          box-shadow: 0 15px 50px #0008;
        }

        .notification span {
          color: #20ff55;
        }

        .notification button {
          border: 0;
          background: transparent;
          color: white;
          font-size: 18px;
          cursor: pointer;
        }

        @media(max-width:900px) {
          .stats {
            grid-template-columns: repeat(2,1fr);
          }

          .heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .message-toolbar {
            align-items: flex-start;
            flex-direction: column;
          }

          .toolbar-controls {
            width: 100%;
            flex-wrap: wrap;
          }

          .search-box {
            flex: 1;
          }

          .search-box input {
            width: 100%;
          }
        }

        @media(max-width:600px) {
          .background-mark {
            right: -40px;
            font-size: 330px;
          }

          .background-label {
            right: 18px;
            bottom: 18px;
            font-size: 8px;
          }

          .topbar {
            height: auto;
            min-height: 70px;
            padding: 13px 4%;
            gap: 10px;
          }

          .top-actions {
            gap: 7px;
          }

          .admin-profile {
            display: none;
          }

          .dashboard {
            width: 92%;
            padding-top: 40px;
          }

          .stats {
            gap: 9px;
          }

          .stat {
            padding: 17px;
          }

          .stat strong {
            font-size: 29px;
          }

          .category-tab {
            min-width: 145px;
          }

          .detail-panel {
            padding: 23px 18px;
          }

          .detail-grid {
            grid-template-columns: 1fr;
          }

          .toolbar-controls select {
            flex: 1;
          }

          .message-card {
            gap: 11px;
          }

          .message-meta {
            gap: 8px;
          }

          .back {
            display: none;
          }
        }

      `}</style>

    </main>
  );
}