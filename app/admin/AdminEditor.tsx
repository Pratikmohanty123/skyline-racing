"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type HomeContent = {
  eyebrow: string;
  title1: string;
  title2: string;
  description: string;
  founded: string;
  affiliation: string;
  category: string;
  focus: string;
  email: string;
  heroImage: string;
  goalsButton: string;
  sponsorsButton: string;
};

const defaultContent: HomeContent = {
  eyebrow: "KIIT UNIVERSITY'S FORMULA STUDENT ELECTRIC TEAM",
  title1: "Built to break",
  title2: "limits!",
  description:
    "Skyline Racing designs, develops and manufactures electric Formula Student race cars, combining innovation, performance and sustainability since 2015.",
  founded: "2015",
  affiliation: "KIIT University",
  category: "Formula Student Electric",
  focus: "Design · Build · Race",
  email: "skylineracing2020@gmail.com",
  heroImage: "",
  goalsButton: "See our goals",
  sponsorsButton: "Partner with us",
};

export default function AdminEditor() {
  const supabase = useMemo(() => createClient(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [content, setContent] = useState<HomeContent>(defaultContent);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  // LOAD HOMEPAGE CONTENT

  useEffect(() => {
    let active = true;

    async function loadContent() {
      try {
        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "home")
          .maybeSingle();

        if (error) throw error;

        if (active && data?.content) {
          setContent({
            ...defaultContent,
            ...data.content,
          });
        }
      } catch (error) {
        console.error("Homepage loading error:", error);

        if (active) {
          setMessage("Unable to load homepage content.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadContent();

    return () => {
      active = false;
    };
  }, [supabase]);

  // UPDATE CONTENT

  const updateField = useCallback(
    (field: keyof HomeContent, value: string) => {
      setContent((previous) => ({
        ...previous,
        [field]: value,
      }));

      setSaved(false);
      setMessage("");
    },
    []
  );

  // UPLOAD HERO IMAGE

  async function uploadHeroImage(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Image must be smaller than 10 MB.");
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      const path = `homepage/${crypto.randomUUID()}.${extension}`;

      const { error } = await supabase.storage
        .from("website-images")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      const { data } = supabase.storage
        .from("website-images")
        .getPublicUrl(path);

      updateField("heroImage", data.publicUrl);

      setMessage("Image uploaded. Publish to update the website.");
    } catch (error) {
      console.error("Image upload error:", error);
      setMessage("Image upload failed. Check Supabase permissions.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // REMOVE IMAGE

  function removeHeroImage() {
    updateField("heroImage", "");
  }

  // PUBLISH CHANGES

  async function publishChanges() {
    setSaving(true);
    setMessage("");
    setSaved(false);

    try {
      const { error } = await supabase
        .from("site_content")
        .upsert(
          {
            id: "home",
            content,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "id",
          }
        );

      if (error) throw error;

      setSaved(true);
      setMessage("Homepage published successfully!");
    } catch (error) {
      console.error("Publish error:", error);
      setMessage("Publishing failed. Check your Supabase permissions.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="loading">
        <div className="loading-logo">SR</div>
        <p>LOADING SKYLINE RACING...</p>

        <style jsx>{`
          .loading {
            min-height: 80vh;
            display: grid;
            place-content: center;
            justify-items: center;
            gap: 12px;
            background: #041008;
            color: #20ff55;
            font-family: Arial, sans-serif;
          }

          .loading-logo {
            font-size: 65px;
            font-weight: 950;
            font-style: italic;
          }

          p {
            font-size: 10px;
            font-weight: 900;
            letter-spacing: 2px;
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="admin-home">
      {/* EDITOR TOOLBAR */}

      <header className="editor-toolbar">
        <div className="toolbar-brand">
          <span className="live-dot" />
          <strong>HOMEPAGE EDITOR</strong>
          <span className="separator">/</span>
          <span className="toolbar-subtitle">
            LIVE CONTENT MANAGEMENT
          </span>
        </div>

        <div className="toolbar-actions">
          <Link
            href="/"
            target="_blank"
            className="preview-button"
            aria-label="Preview public website in a new tab"
          >
            PREVIEW WEBSITE ↗
          </Link>

          <button
            className="publish-button"
            aria-label="Publish homepage changes"
            onClick={publishChanges}
            disabled={saving || uploading}
          >
            {saving ? "PUBLISHING..." : "PUBLISH CHANGES ↗"}
          </button>
        </div>
      </header>

      {/* STATUS MESSAGE */}

      {message && (
        <div className={`status-message ${saved ? "success" : ""}`}>
          <span>{message}</span>
          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}

      {/* HOMEPAGE PREVIEW */}

      <section className="homepage">
        <div className="background-glow" />

        {/* HERO IMAGE */}

        <div className="hero-shape">
          {content.heroImage ? (
            <img
              src={content.heroImage}
              alt="Skyline Racing electric race car"
              className="hero-image"
            />
          ) : (
            <div className="image-placeholder">
              <span>SR</span>
              <p>ENGINEERED TO PERFORM</p>
            </div>
          )}

          <div className="image-overlay" />

          <div className="image-controls">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? "UPLOADING..." : "↑ CHANGE IMAGE"}
            </button>

            {content.heroImage && (
              <button
                className="remove-image"
                onClick={removeHeroImage}
              >
                REMOVE
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={uploadHeroImage}
          />
        </div>

        {/* HERO CONTENT */}

        <div className="hero-content">
          <div className="edit-indicator">
            <span />
            EDITABLE HOMEPAGE CONTENT
          </div>

          <Editable
            value={content.eyebrow}
            onChange={(value) => updateField("eyebrow", value)}
            className="eyebrow"
            placeholder="Enter team description"
          />

          <div className="main-heading">
            <Editable
              value={content.title1}
              onChange={(value) => updateField("title1", value)}
              className="heading-one"
              placeholder="First heading"
            />

            <Editable
              value={content.title2}
              onChange={(value) => updateField("title2", value)}
              className="heading-two"
              placeholder="Second heading"
            />
          </div>

          <Editable
            value={content.description}
            onChange={(value) => updateField("description", value)}
            className="description"
            multiline
            placeholder="Write your homepage description..."
          />

          {/* BUTTONS */}

          <div className="hero-buttons">
            <div className="goal-button">
              <Editable
                value={content.goalsButton}
                onChange={(value) => updateField("goalsButton", value)}
                className="button-text"
                placeholder="Goals button"
              />
            </div>

            <div className="sponsor-button">
              <Editable
                value={content.sponsorsButton}
                onChange={(value) => updateField("sponsorsButton", value)}
                className="button-text"
                placeholder="Sponsors button"
              />
            </div>
          </div>

          <div className="hero-bottom-label">
            <span className="status-dot" />
            ENGINEERING THE FUTURE OF MOTORSPORT
          </div>

          <div className="editing-hint">
            ✎ SELECT TEXT TO EDIT · PUBLISH TO SAVE
          </div>
        </div>

        {/* QUICK FACTS */}

        <aside className="quick-facts">
          <div className="facts-heading">
            <div>
              <span className="facts-eyebrow">GET TO KNOW US</span>
              <h2>
                Quick facts<span>.</span>
              </h2>
            </div>

            <div className="facts-logo">SR</div>
          </div>

          <Fact
            label="Founded"
            value={content.founded}
            onChange={(value) => updateField("founded", value)}
          />

          <Fact
            label="Affiliation"
            value={content.affiliation}
            onChange={(value) => updateField("affiliation", value)}
          />

          <Fact
            label="Category"
            value={content.category}
            onChange={(value) => updateField("category", value)}
          />

          <Fact
            label="Focus"
            value={content.focus}
            onChange={(value) => updateField("focus", value)}
          />

          <div className="contact-fact">
            <p>
              Based at <strong>{content.affiliation}</strong> — reach us
              any time at
            </p>

            <Editable
              value={content.email}
              onChange={(value) => updateField("email", value)}
              className="email"
              placeholder="Contact email"
            />
          </div>
        </aside>
      </section>

      {/* BRAND STRIP */}

      <section className="brand-strip">
        {[
          ["01", "DESIGN"],
          ["02", "ENGINEER"],
          ["03", "INNOVATE"],
          ["04", "RACE"],
        ].map(([number, label]) => (
          <div className="strip-item" key={number}>
            <span>{number}</span>
            <strong>{label}</strong>
          </div>
        ))}
      </section>

      <style jsx>{`
        .admin-home {
          --green: #20ff55;
          --cream: #f5dcd2;

          min-height: 100%;
          background: #050807;
          color: white;
          font-family: Arial, Helvetica, sans-serif;
          overflow-x: clip;
        }

        * {
          box-sizing: border-box;
        }

        .editor-toolbar {
          position: sticky;
          top: var(--site-header-height, 82px);
          z-index: 100;

          min-height: 65px;
          padding: 11px clamp(15px, 4vw, 65px);

          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;

          background: rgba(3, 9, 5, 0.97);
          border-bottom: 1px solid rgba(32, 255, 85, 0.22);
          backdrop-filter: blur(18px);
        }

        .toolbar-brand,
        .toolbar-actions {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .toolbar-brand {
          color: var(--green);
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .toolbar-subtitle {
          color: #aab6ad;
          font-size: 9px;
          white-space: nowrap;
        }

        .separator {
          color: #64746a;
        }

        .live-dot,
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--green);
          box-shadow: 0 0 12px var(--green);
          flex-shrink: 0;
        }

        .preview-button,
        .publish-button {
          min-height: 43px;
          padding: 12px 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;

          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          white-space: nowrap;
          text-decoration: none;
          transition: 0.2s;
        }

        .preview-button {
          color: var(--cream);
          background: transparent;
          border: 1px solid rgba(255, 255, 255, 0.22);
        }

        .preview-button:hover {
          border-color: var(--green);
          color: var(--green);
        }

        .publish-button {
          color: #041006;
          background: var(--green);
          border: 1px solid var(--green);
          cursor: pointer;
        }

        .publish-button:hover {
          background: #75ff91;
          transform: translateY(-2px);
        }

        .publish-button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
          transform: none;
        }

        .status-message {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px 5%;
          color: #ffd0d0;
          background: rgba(110, 35, 35, 0.95);
          font-size: 11px;
        }

        .status-message.success {
          color: #caffd5;
          background: rgba(10, 105, 39, 0.95);
        }

        .status-message button {
          color: white;
          background: transparent;
          border: 0;
          font-size: 22px;
          cursor: pointer;
        }

        .homepage {
          position: relative;
          isolation: isolate;

          min-height: calc(100vh - 145px);
          padding: 65px 9%;

          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          align-items: center;
          gap: 6%;

          overflow: hidden;
          background: #050807;
        }

        .background-glow {
          position: absolute;
          inset: 0;
          z-index: -2;
          pointer-events: none;

          background:
            radial-gradient(
              ellipse at 22% 45%,
              rgba(0, 255, 65, 0.37),
              transparent 52%
            ),
            radial-gradient(
              ellipse at 80% 75%,
              rgba(0, 190, 55, 0.2),
              transparent 45%
            );
        }

        .hero-shape {
          position: absolute;
          z-index: -1;

          right: -8%;
          top: -20%;
          width: 38%;
          height: 145%;

          overflow: hidden;

          background: linear-gradient(
            145deg,
            #16c641,
            #078d2b,
            #034f1c
          );

          transform: skewX(-16deg);
        }

        .hero-image {
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0.8;
          transform: skewX(16deg) scale(1.2);
        }

        .image-placeholder {
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          transform: skewX(16deg);
        }

        .image-placeholder span {
          font-size: 100px;
          font-weight: 950;
          font-style: italic;
          color: white;
        }

        .image-placeholder p {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 3px;
        }

        .image-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            90deg,
            rgba(0, 0, 0, 0.05),
            rgba(0, 0, 0, 0.35)
          );
          pointer-events: none;
        }

        .image-controls {
          position: absolute;
          z-index: 10;
          bottom: 22%;
          left: 50%;
          transform: translateX(-50%) skewX(16deg);

          display: flex;
          gap: 8px;
          width: max-content;
          max-width: 95%;
        }

        .image-controls button {
          padding: 11px 13px;
          background: var(--green);
          color: #041006;
          border: 0;
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
          white-space: nowrap;
        }

        .image-controls .remove-image {
          color: white;
          background: #a92c35;
        }

        .hero-content {
          position: relative;
          z-index: 2;
          min-width: 0;
        }

        .edit-indicator {
          display: inline-flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 20px;
          padding: 8px 12px;

          color: var(--green);
          background: rgba(32, 255, 85, 0.07);
          border: 1px solid rgba(32, 255, 85, 0.25);

          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.4px;
        }

        .edit-indicator span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--green);
        }

        .main-heading {
          width: 100%;
          margin: 10px 0 22px;
        }

        .description {
          width: 100%;
          max-width: 570px;
          margin-bottom: 23px;
        }

        .hero-buttons {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .hero-buttons > div {
          min-width: 0;
          max-width: 100%;
          padding: 14px 20px;

          display: flex;
          justify-content: center;
          align-items: center;

          border-radius: 7px;
          text-align: center;
          transition: 0.2s;
        }

        .goal-button {
          color: #101010;
          background: var(--cream);
          border: 1px solid var(--cream);
        }

        .sponsor-button {
          color: var(--cream);
          background: transparent;
          border: 1px solid var(--cream);
        }

        .hero-buttons > div:hover {
          color: #041006;
          background: var(--green);
          border-color: var(--green);
        }

        .button-text {
          font-size: 12px;
          font-weight: 900;
        }

        .hero-bottom-label {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 55px;

          color: #8d9b91;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .editing-hint {
          margin-top: 20px;
          color: rgba(32, 255, 85, 0.75);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .quick-facts {
          position: relative;
          z-index: 3;

          padding: 25px;

          background: rgba(5, 8, 7, 0.96);
          border: 1px solid rgba(255, 255, 255, 0.15);
          border-radius: 12px;

          box-shadow: 0 25px 70px rgba(0, 0, 0, 0.4);
          min-width: 0;
          backdrop-filter: blur(12px);
        }

        .facts-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 17px;
        }

        .facts-eyebrow {
          color: var(--green);
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .quick-facts h2 {
          margin-top: 7px;
          font-size: 21px;
          color: var(--cream);
          font-style: italic;
        }

        .quick-facts h2 span {
          color: var(--green);
        }

        .facts-logo {
          color: var(--green);
          font-size: 29px;
          font-weight: 950;
          font-style: italic;
        }

        .contact-fact {
          margin-top: 18px;
        }

        .contact-fact p {
          color: #bfc4bf;
          font-size: 12px;
          line-height: 1.8;
          margin-bottom: 9px;
        }

        .contact-fact strong {
          color: var(--cream);
        }

        .brand-strip {
          position: relative;
          z-index: 4;

          width: 82%;
          margin: 0 auto;
          padding: 20px 0 25px;

          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 15px;

          border-top: 1px solid rgba(32, 255, 85, 0.2);
        }

        .strip-item {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .strip-item span {
          color: var(--green);
          font-size: 10px;
          font-weight: 900;
        }

        .strip-item strong {
          color: #b7c1b9;
          font-size: 10px;
          letter-spacing: 1.5px;
        }

        @media (max-width: 850px) {
          .homepage {
            grid-template-columns: 1fr;
            padding: 55px 7%;
            gap: 40px;
          }

          .hero-shape {
            width: 60%;
            right: -35%;
          }

          .quick-facts {
            max-width: 550px;
          }
        }

        @media (max-width: 600px) {
          .editor-toolbar {
            top: var(--site-header-height, 70px);
            flex-direction: column;
            align-items: stretch;
            gap: 11px;
            padding: 12px 15px;
          }

          .toolbar-brand {
            font-size: 9px;
            gap: 8px;
          }

          .toolbar-subtitle {
            font-size: 8px;
          }

          .toolbar-actions {
            width: 100%;
          }

          .toolbar-actions > * {
            flex: 1;
            min-width: 0;
          }

          .preview-button,
          .publish-button {
            min-height: 40px;
            padding: 10px 7px;
            font-size: 8px;
            letter-spacing: 0.4px;
          }

          .homepage {
            padding: 40px 6%;
          }

          .hero-shape {
            width: 80%;
            right: -55%;
            opacity: 0.45;
          }

          .hero-bottom-label {
            margin-top: 35px;
            font-size: 8px;
          }

          .quick-facts {
            padding: 19px;
          }

          .brand-strip {
            width: 88%;
            grid-template-columns: repeat(2, 1fr);
            row-gap: 20px;
          }

          .image-controls button {
            padding: 9px;
            font-size: 8px;
          }
        }
      `}</style>
    </main>
  );
}

/* =====================================================
   CARET-SAFE EDITABLE TEXT

   - Cursor moves to the right end when you click a field.
   - Cursor stays at the right end while typing.
   - React does not overwrite the active editable element.
   - Pasting text also keeps the cursor at the end.
   - Single-line fields do not create unwanted new lines.
===================================================== */

function Editable({
  value,
  onChange,
  className = "",
  placeholder = "",
  multiline = false,
}: {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  multiline?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);

  // MOVE CURSOR TO THE END

  const moveCaretToEnd = useCallback((element: HTMLElement) => {
    const selection = window.getSelection();

    if (!selection) return;

    const range = document.createRange();

    range.selectNodeContents(element);
    range.collapse(false);

    selection.removeAllRanges();
    selection.addRange(range);
  }, []);

  // SYNC CONTENT ONLY WHEN NOT EDITING

  useLayoutEffect(() => {
    const element = ref.current;

    if (!element) return;

    // Never replace text while the user is typing.
    if (document.activeElement === element) return;

    const nextValue = value ?? "";

    if (element.innerText !== nextValue) {
      element.innerText = nextValue;
    }
  }, [value]);

  // HANDLE TYPING

  const handleInput = (event: React.FormEvent<HTMLElement>) => {
    const element = event.currentTarget;

    const nextValue = multiline
      ? element.innerText.replace(/\r\n/g, "\n")
      : element.innerText.replace(/[\r\n]+/g, " ");

    onChange(nextValue);

    // Always keep cursor at the right end.
    requestAnimationFrame(() => {
      if (document.activeElement === element) {
        moveCaretToEnd(element);
      }
    });
  };

  // PREVENT ENTER IN SINGLE-LINE FIELDS

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLElement>
  ) => {
    if (!multiline && event.key === "Enter") {
      event.preventDefault();
    }
  };

  // HANDLE PASTE

  const handlePaste = (
    event: React.ClipboardEvent<HTMLElement>
  ) => {
    event.preventDefault();

    const element = event.currentTarget;

    const plainText = event.clipboardData.getData("text/plain");

    const cleanText = multiline
      ? plainText.replace(/\r\n/g, "\n")
      : plainText.replace(/[\r\n]+/g, " ");

    const selection = window.getSelection();

    if (!selection || !selection.rangeCount) {
      element.append(document.createTextNode(cleanText));

      onChange(element.innerText);

      moveCaretToEnd(element);
      return;
    }

    const range = selection.getRangeAt(0);

    range.deleteContents();

    const textNode = document.createTextNode(cleanText);

    range.insertNode(textNode);

    range.setStartAfter(textNode);
    range.collapse(true);

    selection.removeAllRanges();
    selection.addRange(range);

    onChange(element.innerText);

    requestAnimationFrame(() => {
      if (document.activeElement === element) {
        moveCaretToEnd(element);
      }
    });
  };

  // HANDLE FOCUS

  const handleFocus = (
    event: React.FocusEvent<HTMLElement>
  ) => {
    const element = event.currentTarget;

    requestAnimationFrame(() => {
      if (document.activeElement === element) {
        moveCaretToEnd(element);
      }
    });
  };

  const editableProps = {
    contentEditable: true,
    suppressContentEditableWarning: true,
    "data-placeholder": placeholder,
    role: "textbox" as const,
    "aria-label": placeholder,
    spellCheck: true,
    onInput: handleInput,
    onKeyDown: handleKeyDown,
    onPaste: handlePaste,
    onFocus: handleFocus,
  };

  return (
    <>
      <style jsx>{`
        .editable {
          display: ${multiline ? "block" : "inline-block"};
          width: ${multiline ? "100%" : "auto"};
          max-width: 100%;
          min-width: 0;

          outline: none;

          white-space: ${multiline ? "pre-wrap" : "normal"};
          overflow-wrap: anywhere;

          cursor: text;
          caret-color: #20ff55;

          border: 1px dashed transparent;
          border-radius: 3px;

          transition: border-color 0.2s, background 0.2s;
        }

        .editable:hover {
          border-bottom-color: rgba(32, 255, 85, 0.55);
          background: rgba(32, 255, 85, 0.035);
        }

        .editable:focus {
          border-bottom-color: #20ff55;
          background: rgba(32, 255, 85, 0.055);
        }

        .editable:empty::before {
          content: attr(data-placeholder);
          color: rgba(32, 255, 85, 0.55);
          pointer-events: none;
        }

        .eyebrow {
          display: block;
          width: fit-content;
          max-width: 100%;
          margin-bottom: 12px;

          color: #76e58a;
          font-size: clamp(9px, 0.85vw, 12px);
          font-weight: 900;
          letter-spacing: 2px;
        }

        .heading-one,
        .heading-two {
          display: block;
          width: fit-content;
          max-width: 100%;

          font-size: clamp(40px, 6.3vw, 100px);
          font-weight: 950;
          font-style: italic;
          letter-spacing: -0.055em;
          line-height: 1.02;
        }

        .heading-one {
          color: #f5dcd2;
        }

        .heading-two {
          color: #20ff55;
        }

        .description {
          min-height: 50px;
          padding: 5px 2px;

          color: #c8ccc8;
          font-size: 15px;
          line-height: 1.9;
        }

        .button-text {
          color: inherit;
          font-size: 12px;
          font-weight: 900;
          text-align: center;
        }

        .email {
          display: block;
          width: 100%;

          color: #20ff55;
          font-size: 12px;
          font-weight: 800;
        }

        .fact-value {
          color: white;
          text-align: right;
          overflow-wrap: anywhere;
        }

        @media (max-width: 850px) {
          .heading-one,
          .heading-two {
            font-size: clamp(44px, 9vw, 76px);
          }
        }

        @media (max-width: 600px) {
          .heading-one,
          .heading-two {
            font-size: clamp(38px, 10vw, 62px);
            letter-spacing: -0.045em;
          }

          .eyebrow {
            font-size: 9px;
            letter-spacing: 1.2px;
          }

          .button-text {
            font-size: 10px;
          }
        }
      `}</style>

      {multiline ? (
        <div
          ref={ref as React.RefObject<HTMLDivElement>}
          className={`editable ${className}`}
          aria-multiline="true"
          {...editableProps}
        />
      ) : (
        <span
          ref={ref as React.RefObject<HTMLSpanElement>}
          className={`editable ${className}`}
          {...editableProps}
        />
      )}
    </>
  );
}

/* QUICK FACT ROW */

function Fact({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="fact-row">
      <span className="fact-label">{label}</span>

      <Editable
        value={value}
        onChange={onChange}
        className="fact-value"
        placeholder={label}
      />

      <style jsx>{`
        .fact-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          padding: 14px 5px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          font-size: 13px;
        }

        .fact-label {
          color: #e6bfb2;
          font-weight: 700;
          flex-shrink: 0;
        }

        @media (max-width: 600px) {
          .fact-row {
            font-size: 12px;
          }

          .fact-label {
            font-size: 10px;
          }
        }
      `}</style>
    </div>
  );
}