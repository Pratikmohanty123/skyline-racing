"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type SponsorContent = {
  eyebrow: string;
  title1: string;
  title2: string;
  description: string;
  contactEmail: string;
  sectionEyebrow: string;
  sectionTitle1: string;
  sectionTitle2: string;
  benefits: string[];
  packages: string[];
  sponsors: string[];
};

const defaults: SponsorContent = {
  eyebrow: "SKYLINE RACING / PARTNERSHIP 2026–27",
  title1: "POWERING",
  title2: "POSSIBILITIES.",
  description:
    "Great engineering needs great partners. Join Skyline Racing in developing the future of electric motorsport and innovation.",
  contactEmail: "skylineracing2020@gmail.com",
  sectionEyebrow: "01 / WHY PARTNER WITH US",
  sectionTitle1: "MORE THAN",
  sectionTitle2: "SPONSORSHIP.",
  benefits: [
    "Brand Visibility",
    "Industry Connection",
    "Technical Collaboration",
    "Talent Development",
  ],
  packages: ["BRONZE", "SILVER", "GOLD"],
  sponsors: [
    "A Commercial",
    "Tesla",
    "Allium Designer",
    "Black Diamond Motors",
    "SimScale",
    "Ansys",
    "SOLIDWORKS",
    "Bender",
    "Goodyear",
    "Analog Devices",
  ],
};

function normaliseContent(saved: any): SponsorContent {
  if (!saved || typeof saved !== "object") return { ...defaults };
  return {
    eyebrow: typeof saved.eyebrow === "string" ? saved.eyebrow : defaults.eyebrow,
    title1: typeof saved.title1 === "string" ? saved.title1 : defaults.title1,
    title2: typeof saved.title2 === "string" ? saved.title2 : defaults.title2,
    description:
      typeof saved.description === "string" ? saved.description : defaults.description,
    contactEmail:
      typeof saved.contactEmail === "string"
        ? saved.contactEmail
        : defaults.contactEmail,
    sectionEyebrow:
      typeof saved.sectionEyebrow === "string"
        ? saved.sectionEyebrow
        : defaults.sectionEyebrow,
    sectionTitle1:
      typeof saved.sectionTitle1 === "string"
        ? saved.sectionTitle1
        : defaults.sectionTitle1,
    sectionTitle2:
      typeof saved.sectionTitle2 === "string"
        ? saved.sectionTitle2
        : defaults.sectionTitle2,
    benefits: Array.isArray(saved.benefits)
      ? saved.benefits.filter((item: unknown) => typeof item === "string")
      : [...defaults.benefits],
    packages: Array.isArray(saved.packages)
      ? saved.packages.filter((item: unknown) => typeof item === "string")
      : [...defaults.packages],
    sponsors: Array.isArray(saved.sponsors)
      ? saved.sponsors.filter(
          (item: unknown) => typeof item === "string" && item.trim().length > 0,
        )
      : [...defaults.sponsors],
  };
}

export default function SponsorsAdminEditor() {
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [content, setContent] = useState<SponsorContent>({ ...defaults });
  const [newSponsor, setNewSponsor] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const update = <K extends keyof SponsorContent>(
    key: K,
    value: SponsorContent[K],
  ) => setContent((current) => ({ ...current, [key]: value }));

  const loadContent = useCallback(async () => {
    setLoading(true);
    setMessage("");

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.replace("/admin/login");
      return;
    }

    const { data, error } = await supabase
      .from("site_content")
      .select("content")
      .eq("id", "sponsors")
      .maybeSingle();

    if (error) {
      setMessage(`Could not load sponsor content: ${error.message}`);
      setMessageType("error");
    } else {
      setContent(normaliseContent(data?.content));
    }

    setLoading(false);
  }, [router, supabase]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  const addSponsor = () => {
    const name = newSponsor.trim();
    if (!name) {
      setMessage("Enter a sponsor name first.");
      setMessageType("error");
      return;
    }

    const exists = content.sponsors.some(
      (item) => item.toLowerCase() === name.toLowerCase(),
    );
    if (exists) {
      setMessage("This sponsor is already in the list.");
      setMessageType("error");
      return;
    }

    update("sponsors", [...content.sponsors, name]);
    setNewSponsor("");
    setMessage(`${name} added to the sponsor ticker. Publish to update the website.`);
    setMessageType("success");
  };

  const removeSponsor = (index: number) => {
    const removed = content.sponsors[index];
    update(
      "sponsors",
      content.sponsors.filter((_, itemIndex) => itemIndex !== index),
    );
    setMessage(`${removed} removed. Publish to update the website.`);
    setMessageType("success");
  };

  const publishChanges = async () => {
    setSaving(true);
    setMessage("");

    const { error } = await supabase.from("site_content").upsert(
      {
        id: "sponsors",
        content: {
          ...content,
          sponsors: content.sponsors.map((name) => name.trim()).filter(Boolean),
        },
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );

    if (error) {
      setMessage(`Publish failed: ${error.message}`);
      setMessageType("error");
    } else {
      setMessage("Published successfully. Your public Sponsors page is now updated.");
      setMessageType("success");
    }

    setSaving(false);
  };

  const resetToDefaults = () => {
    if (
      !window.confirm(
        "Reset all sponsor page content to the original default content? Publish to save this change.",
      )
    ) {
      return;
    }
    setContent({ ...defaults, benefits: [...defaults.benefits], packages: [...defaults.packages], sponsors: [...defaults.sponsors] });
    setMessage("Default content restored in the editor. Publish to save it.");
    setMessageType("success");
  };

  if (loading) {
    return (
      <main className="loading-screen">
        <span className="pulse-dot" />
        LOADING SPONSOR EDITOR
        <style jsx>{`
          .loading-screen {
            min-height: 100svh;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            background: #050807;
            color: #20ff55;
            font: 900 11px Arial, sans-serif;
            letter-spacing: 3px;
          }
          .pulse-dot {
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #20ff55;
            box-shadow: 0 0 14px #20ff55;
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="admin-page">
      {/* Fixed navigation: remains visible while the editor is in use. */}
      <header className="admin-topbar">
        <Link href="/" className="brand">
          <span className="brand-mark">SR</span>
          <span>
            SKYLINE RACING
            <small>SPONSOR MANAGEMENT</small>
          </span>
        </Link>

        <nav className="top-links" aria-label="Admin page navigation">
          <Link href="/">HOME ↗</Link>
          <Link href="/cars">CARS ↗</Link>
          <Link href="/sponsors" className="active-link">SPONSOR WEBSITE ↗</Link>
        </nav>

        <button className="publish-button" onClick={publishChanges} disabled={saving}>
          {saving ? "PUBLISHING..." : "PUBLISH CHANGES"} <span>↗</span>
        </button>
      </header>

      <div className="editor-content">
        <div className="page-intro">
          <div>
            <span className="kicker">SKYLINE RACING / CONTENT CONTROL</span>
            <h1>SPONSOR <span>EDITOR.</span></h1>
            <p>Manage the public sponsorship page and the moving partner ticker.</p>
          </div>
          <button className="reset-button" onClick={resetToDefaults}>RESET DEFAULTS</button>
        </div>

        {message && (
          <div className={`status-message ${messageType}`} role="status">
            <span>{messageType === "success" ? "✓" : "!"}</span>
            {message}
          </div>
        )}

        <section className="editor-layout">
          <div className="edit-column">
            <section className="edit-card">
              <div className="card-heading">
                <span>01 / MAIN PAGE CONTENT</span>
                <small>LIVE PREVIEW BELOW</small>
              </div>

              <label>
                <span>Top eyebrow</span>
                <input value={content.eyebrow} onChange={(e) => update("eyebrow", e.target.value)} />
              </label>

              <div className="two-fields">
                <label>
                  <span>Main title — line 1</span>
                  <input value={content.title1} onChange={(e) => update("title1", e.target.value)} />
                </label>
                <label>
                  <span>Main title — green line</span>
                  <input value={content.title2} onChange={(e) => update("title2", e.target.value)} />
                </label>
              </div>

              <label>
                <span>Description</span>
                <textarea rows={3} value={content.description} onChange={(e) => update("description", e.target.value)} />
              </label>

              <label>
                <span>Contact email</span>
                <input type="email" value={content.contactEmail} onChange={(e) => update("contactEmail", e.target.value)} />
              </label>
            </section>

            <section className="edit-card">
              <div className="card-heading">
                <span>02 / PARTNERSHIP BENEFITS</span>
                <small>RIGHT SIDE OF PAGE</small>
              </div>

              <label>
                <span>Section eyebrow</span>
                <input value={content.sectionEyebrow} onChange={(e) => update("sectionEyebrow", e.target.value)} />
              </label>

              <div className="two-fields">
                <label>
                  <span>Section title — line 1</span>
                  <input value={content.sectionTitle1} onChange={(e) => update("sectionTitle1", e.target.value)} />
                </label>
                <label>
                  <span>Section title — green line</span>
                  <input value={content.sectionTitle2} onChange={(e) => update("sectionTitle2", e.target.value)} />
                </label>
              </div>

              <div className="array-heading"><span>Benefit items</span><small>ONE ITEM PER ROW</small></div>
              {content.benefits.map((benefit, index) => (
                <div className="array-row" key={`benefit-${index}`}>
                  <span className="row-number">{String(index + 1).padStart(2, "0")}</span>
                  <input
                    value={benefit}
                    onChange={(e) => update("benefits", content.benefits.map((item, i) => i === index ? e.target.value : item))}
                  />
                  <button className="remove-button" onClick={() => update("benefits", content.benefits.filter((_, i) => i !== index))} aria-label={`Remove benefit ${benefit}`}>×</button>
                </div>
              ))}
              <button className="add-secondary" onClick={() => update("benefits", [...content.benefits, "New benefit"])}>+ ADD BENEFIT</button>

              <div className="array-heading package-heading"><span>Partnership levels</span><small>BRONZE / SILVER / GOLD</small></div>
              {content.packages.map((item, index) => (
                <div className="array-row" key={`package-${index}`}>
                  <span className="row-number">{String(index + 1).padStart(2, "0")}</span>
                  <input
                    value={item}
                    onChange={(e) => update("packages", content.packages.map((value, i) => i === index ? e.target.value : value))}
                  />
                  <button className="remove-button" onClick={() => update("packages", content.packages.filter((_, i) => i !== index))} aria-label={`Remove package ${item}`}>×</button>
                </div>
              ))}
              <button className="add-secondary" onClick={() => update("packages", [...content.packages, "NEW LEVEL"])}>+ ADD LEVEL</button>
            </section>

            <section className="edit-card sponsor-manager">
              <div className="card-heading">
                <span>03 / SPONSOR MANAGER</span>
                <small>LIVE TICKER CONTROL</small>
              </div>
              <p className="manager-copy">
                Add a sponsor name here. It will appear automatically in the moving sponsor strip preview and on the public page after publishing.
              </p>

              <div className="add-sponsor-form">
                <input
                  value={newSponsor}
                  onChange={(e) => setNewSponsor(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addSponsor();
                    }
                  }}
                  placeholder="Enter sponsor name..."
                  aria-label="New sponsor name"
                />
                <button onClick={addSponsor}>ADD SPONSOR <span>+</span></button>
              </div>

              <div className="sponsor-list-heading">
                <span>ALL SPONSORS</span>
                <strong>{content.sponsors.length} PARTNERS</strong>
              </div>

              {content.sponsors.length > 0 ? (
                <div className="sponsor-list">
                  {content.sponsors.map((sponsor, index) => (
                    <div className="sponsor-row" key={`${sponsor}-${index}`}>
                      <span className="sponsor-index">{String(index + 1).padStart(2, "0")}</span>
                      <span className="sponsor-name">{sponsor}</span>
                      <button onClick={() => removeSponsor(index)} aria-label={`Delete ${sponsor}`} title={`Delete ${sponsor}`}>
                        DELETE <b>×</b>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-sponsors">NO SPONSORS ADDED YET.</div>
              )}
            </section>
          </div>

          <aside className="preview-column">
            <div className="preview-label">
              <span>PUBLIC PAGE PREVIEW</span>
              <span className="live-indicator"><i /> EDITING PREVIEW</span>
            </div>

            <div className="sponsor-preview">
              <section className="preview-main">
                <div className="preview-left">
                  <div className="preview-eyebrow">{content.eyebrow || " "}</div>
                  <h2>{content.title1 || " "}<br /><span>{content.title2 || " "}</span></h2>
                  <p>{content.description || " "}</p>
                  <a href={`mailto:${content.contactEmail}`}>BECOME A PARTNER <b>↗</b></a>
                </div>

                <div className="preview-right">
                  <div className="preview-eyebrow">{content.sectionEyebrow || " "}</div>
                  <h3>{content.sectionTitle1 || " "}<br /><span>{content.sectionTitle2 || " "}</span></h3>
                  <div className="preview-benefits">
                    {content.benefits.map((benefit, index) => (
                      <div key={`preview-benefit-${index}`}>
                        <span>{String(index + 1).padStart(2, "0")}</span>
                        <strong>{benefit}</strong>
                        <b>↗</b>
                      </div>
                    ))}
                  </div>
                  <div className="preview-packages">
                    <small>PARTNERSHIP LEVELS</small>
                    <div>{content.packages.map((item, index) => <b key={`preview-package-${index}`}>{item}</b>)}</div>
                  </div>
                </div>
              </section>

              <section className="preview-marquee">
                <div className="preview-marquee-heading">
                  <span>02 / OUR PARTNERS</span>
                  <small>POWERED BY GREAT PARTNERS.</small>
                </div>
                <div className="ticker-window">
                  {content.sponsors.length ? (
                    <div className="ticker-track">
                      {[...content.sponsors, ...content.sponsors].map((sponsor, index) => (
                        <div className="ticker-item" key={`${sponsor}-${index}`}>{sponsor}<span>✳</span></div>
                      ))}
                    </div>
                  ) : <div className="ticker-empty">OUR PARTNERS WILL BE ANNOUNCED SOON.</div>}
                </div>
              </section>

              <footer className="preview-footer">
                <b>SKYLINE RACING</b>
                <span>ENGINEERED FOR PERFORMANCE.</span>
                <a href={`mailto:${content.contactEmail}`}>LET'S CONNECT ↗</a>
              </footer>
            </div>

            <div className="preview-note">
              <span>↗</span> Preview updates as you edit. Click <b>PUBLISH CHANGES</b> to update the live Sponsors page.
            </div>
          </aside>
        </section>
      </div>

      <style jsx global>{`
        * { box-sizing: border-box; }
        body { margin: 0; background: #050807; }
      `}</style>
      <style jsx>{`
        .admin-page {
          min-height: 100svh;
          background: #050807;
          color: #f4f7f4;
          font-family: Arial, Helvetica, sans-serif;
          padding-top: 76px;
          padding-bottom: 50px;
        }
        .admin-topbar {
          position: fixed;
          z-index: 1000;
          top: 0;
          left: 0;
          right: 0;
          height: 76px;
          padding: 0 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 22px;
          background: rgba(5, 8, 7, .97);
          border-bottom: 1px solid #26372b;
          backdrop-filter: blur(16px);
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 11px;
          color: #f4f7f4;
          text-decoration: none;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1.5px;
          white-space: nowrap;
        }
        .brand-mark {
          width: 37px;
          height: 37px;
          display: grid;
          place-items: center;
          border: 1px solid #20ff55;
          color: #20ff55;
          font-size: 13px;
          letter-spacing: -1px;
        }
        .brand small {
          display: block;
          margin-top: 5px;
          color: #7f9083;
          font-size: 8px;
          letter-spacing: 2px;
        }
        .top-links { display: flex; align-items: center; gap: 25px; }
        .top-links a {
          color: #9aa79e;
          text-decoration: none;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.4px;
          white-space: nowrap;
          transition: color .2s;
        }
        .top-links a:hover, .top-links .active-link { color: #20ff55; }
        .publish-button {
          border: 0;
          padding: 13px 17px;
          background: #20ff55;
          color: #041007;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
          white-space: nowrap;
          transition: .2s;
        }
        .publish-button:hover { background: #fff; transform: translateY(-1px); }
        .publish-button:disabled { opacity: .55; cursor: wait; transform: none; }
        .publish-button span { margin-left: 12px; font-size: 13px; }
        .editor-content { width: min(1500px, 92%); margin: 0 auto; }
        .page-intro {
          display: flex;
          justify-content: space-between;
          align-items: end;
          gap: 20px;
          padding: 36px 0 25px;
          border-bottom: 1px solid #26372b;
        }
        .kicker, .card-heading, .preview-label, .sponsor-list-heading {
          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2px;
        }
        .page-intro h1 {
          margin: 12px 0 8px;
          font-size: clamp(32px, 4vw, 54px);
          line-height: .95;
          letter-spacing: -2.5px;
          font-weight: 900;
        }
        .page-intro h1 span { color: #20ff55; }
        .page-intro p { margin: 0; color: #89978d; font-size: 12px; line-height: 1.6; }
        .reset-button {
          background: transparent;
          border: 1px solid #3a4b3e;
          color: #aab6ad;
          padding: 12px 15px;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
          cursor: pointer;
          white-space: nowrap;
        }
        .reset-button:hover { border-color: #20ff55; color: #20ff55; }
        .status-message {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 18px 0 0;
          padding: 12px 15px;
          font-size: 11px;
          line-height: 1.5;
          border: 1px solid #29432f;
          background: #0b160e;
          color: #b9ffc7;
        }
        .status-message span { color: #20ff55; font-weight: 900; }
        .status-message.error { border-color: #6c3535; background: #1a0c0c; color: #ffc1c1; }
        .status-message.error span { color: #ff7070; }
        .editor-layout {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(420px, .95fr);
          align-items: start;
          gap: 28px;
          padding-top: 25px;
        }
        .edit-column { display: grid; gap: 18px; min-width: 0; }
        .edit-card {
          padding: 22px;
          border: 1px solid #26372b;
          background: linear-gradient(145deg, #0b110d, #070b08);
        }
        .card-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding-bottom: 16px;
          margin-bottom: 17px;
          border-bottom: 1px solid #26372b;
        }
        .card-heading small, .array-heading small {
          color: #68776d;
          font-size: 8px;
          letter-spacing: 1.2px;
          text-align: right;
        }
        label { display: block; min-width: 0; margin-bottom: 15px; }
        label > span, .array-heading > span {
          display: block;
          margin-bottom: 8px;
          color: #a5b1a8;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .7px;
        }
        input, textarea {
          width: 100%;
          min-width: 0;
          border: 1px solid #2a3a2e;
          outline: none;
          background: #050907;
          color: #edf4ee;
          padding: 12px 13px;
          border-radius: 0;
          font: 12px Arial, sans-serif;
          transition: border-color .2s;
        }
        input:focus, textarea:focus { border-color: #20ff55; }
        textarea { resize: vertical; line-height: 1.6; }
        .two-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 13px; }
        .array-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin: 12px 0;
        }
        .array-heading > span { margin: 0; }
        .array-row {
          display: grid;
          grid-template-columns: 30px minmax(0, 1fr) 34px;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
        }
        .array-row input { padding: 10px 11px; }
        .row-number { color: #20ff55; font-size: 9px; }
        .remove-button {
          height: 36px;
          border: 1px solid #493434;
          background: transparent;
          color: #e38d8d;
          font-size: 20px;
          cursor: pointer;
        }
        .remove-button:hover { background: #351515; border-color: #e35c5c; }
        .add-secondary {
          margin-top: 5px;
          padding: 9px 12px;
          border: 1px solid #31543a;
          background: transparent;
          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
        }
        .add-secondary:hover { background: #102316; }
        .package-heading { margin-top: 23px; }
        .manager-copy {
          margin: -3px 0 17px;
          color: #8e9b91;
          font-size: 11px;
          line-height: 1.7;
        }
        .add-sponsor-form { display: grid; grid-template-columns: 1fr auto; gap: 9px; }
        .add-sponsor-form input { min-height: 43px; }
        .add-sponsor-form button {
          padding: 0 16px;
          border: 0;
          background: #20ff55;
          color: #041007;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: .7px;
          cursor: pointer;
          white-space: nowrap;
        }
        .add-sponsor-form button:hover { background: white; }
        .add-sponsor-form button span { margin-left: 8px; font-size: 15px; }
        .sponsor-list-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin: 22px 0 10px;
          padding-bottom: 10px;
          border-bottom: 1px solid #26372b;
        }
        .sponsor-list-heading strong { color: #839187; font-size: 8px; letter-spacing: 1px; }
        .sponsor-list { display: grid; gap: 7px; }
        .sponsor-row {
          min-height: 43px;
          display: grid;
          grid-template-columns: 30px minmax(0, 1fr) auto;
          align-items: center;
          gap: 10px;
          padding: 6px 9px;
          border: 1px solid #1f3024;
          background: #080e0a;
        }
        .sponsor-index { color: #20ff55; font-size: 9px; }
        .sponsor-name { overflow-wrap: anywhere; color: #dce5de; font-size: 12px; font-weight: 700; }
        .sponsor-row button {
          border: 1px solid #503232;
          background: transparent;
          color: #d78b8b;
          padding: 7px 9px;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: .7px;
          cursor: pointer;
        }
        .sponsor-row button:hover { background: #351515; border-color: #e35c5c; }
        .sponsor-row button b { margin-left: 5px; font-size: 13px; }
        .empty-sponsors { padding: 22px 10px; border: 1px dashed #314235; color: #839187; font-size: 10px; letter-spacing: 1.5px; text-align: center; }
        .preview-column { position: sticky; top: 96px; min-width: 0; }
        .preview-label { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 11px; }
        .live-indicator { color: #829187; font-size: 8px; letter-spacing: 1px; }
        .live-indicator i { display: inline-block; width: 6px; height: 6px; margin-right: 6px; border-radius: 50%; background: #20ff55; box-shadow: 0 0 9px #20ff55; }
        .sponsor-preview {
          min-height: 590px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          padding: 25px 23px 16px;
          border: 1px solid #314235;
          background: #050807;
        }
        .preview-main {
          flex: 1;
          display: grid;
          grid-template-columns: 1fr .9fr;
          align-items: center;
          gap: 20px;
          padding-bottom: 23px;
        }
        .preview-eyebrow { color: #20ff55; font-size: 7px; font-weight: 900; letter-spacing: 1.5px; line-height: 1.5; }
        .preview-left h2 {
          margin: 22px 0 16px;
          color: #f4f7f4;
          font-size: clamp(28px, 3vw, 43px);
          line-height: .95;
          letter-spacing: -2px;
          overflow-wrap: anywhere;
        }
        .preview-left h2 span, .preview-right h3 span { color: #20ff55; }
        .preview-left p { max-width: 290px; color: #9aa79e; font-size: 9px; line-height: 1.8; }
        .preview-left a {
          display: inline-flex;
          align-items: center;
          gap: 15px;
          margin-top: 9px;
          padding: 11px 12px;
          background: #20ff55;
          color: #041007;
          text-decoration: none;
          font-size: 7px;
          font-weight: 900;
          letter-spacing: .7px;
        }
        .preview-right { padding-left: 16px; border-left: 1px solid #243329; }
        .preview-right h3 { margin: 13px 0 15px; font-size: clamp(17px, 2vw, 25px); line-height: 1; letter-spacing: -1px; overflow-wrap: anywhere; }
        .preview-benefits { border-top: 1px solid #26372b; }
        .preview-benefits > div { display: grid; grid-template-columns: 22px 1fr 12px; align-items: center; gap: 5px; padding: 9px 0; border-bottom: 1px solid #26372b; }
        .preview-benefits span, .preview-benefits b { color: #20ff55; font-size: 7px; }
        .preview-benefits strong { color: #dce5de; font-size: 8px; font-weight: 500; }
        .preview-packages { margin-top: 16px; }
        .preview-packages small { color: #7f9083; font-size: 7px; letter-spacing: 1px; }
        .preview-packages > div { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }
        .preview-packages b { color: #20ff55; font-size: 8px; letter-spacing: .5px; }
        .preview-marquee { flex-shrink: 0; overflow: hidden; padding-top: 13px; border-top: 1px solid #26372b; }
        .preview-marquee-heading { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 9px; color: #20ff55; font-size: 7px; font-weight: 900; letter-spacing: 1px; }
        .preview-marquee-heading small { color: #a6b1a8; font-size: 6px; letter-spacing: .7px; }
        .ticker-window { width: 100%; overflow: hidden; }
        .ticker-track { display: flex; width: max-content; animation: sponsorTicker 24s linear infinite; }
        .ticker-window:hover .ticker-track { animation-play-state: paused; }
        .ticker-item { display: flex; align-items: center; gap: 17px; padding: 10px 17px; border-right: 1px solid #26372b; color: #dce5de; white-space: nowrap; font-size: 11px; font-weight: 800; }
        .ticker-item span { color: #20ff55; }
        .ticker-empty { padding: 13px 0; color: #9aa79e; font-size: 8px; letter-spacing: 1px; }
        @keyframes sponsorTicker { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        .preview-footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding-top: 12px; margin-top: 13px; border-top: 1px solid #26372b; font-size: 6px; letter-spacing: 1px; }
        .preview-footer b, .preview-footer a { color: #20ff55; text-decoration: none; }
        .preview-footer span { color: #78877c; }
        .preview-note { display: flex; align-items: flex-start; gap: 8px; margin-top: 12px; color: #819087; font-size: 9px; line-height: 1.6; }
        .preview-note > span { color: #20ff55; }
        .preview-note b { color: #c5d0c7; }
        @media (max-width: 1100px) {
          .editor-layout { grid-template-columns: 1fr; }
          .preview-column { position: static; }
          .sponsor-preview { min-height: 520px; }
        }
        @media (max-width: 700px) {
          .admin-page { padding-top: 116px; }
          .admin-topbar { height: 108px; padding: 10px 4%; display: grid; grid-template-columns: 1fr auto; gap: 7px 10px; }
          .brand { grid-column: 1; grid-row: 1; }
          .publish-button { grid-column: 2; grid-row: 1; padding: 11px 10px; font-size: 8px; }
          .top-links { grid-column: 1 / -1; grid-row: 2; justify-content: space-between; gap: 10px; }
          .top-links a { font-size: 8px; }
          .editor-content { width: 92%; }
          .page-intro { align-items: flex-start; flex-direction: column; padding-top: 27px; }
          .page-intro h1 { font-size: 38px; }
          .editor-layout { padding-top: 17px; gap: 20px; }
          .edit-card { padding: 15px; }
          .two-fields { grid-template-columns: 1fr; gap: 0; }
          .card-heading { align-items: flex-start; flex-direction: column; }
          .card-heading small { text-align: left; }
          .add-sponsor-form { grid-template-columns: 1fr; }
          .add-sponsor-form button { min-height: 42px; }
          .sponsor-preview { min-height: 0; padding: 18px 14px 13px; }
          .preview-main { grid-template-columns: 1fr; gap: 22px; }
          .preview-left h2 { font-size: 42px; }
          .preview-right { padding: 17px 0 0; border-left: 0; border-top: 1px solid #243329; }
          .preview-right h3 { font-size: 28px; }
          .preview-footer span { display: none; }
          .preview-marquee-heading small { display: none; }
        }
      `}</style>
    </main>
  );
}
