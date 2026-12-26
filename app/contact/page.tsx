"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type ContactContent = {
  eyebrow: string;
  title1: string;
  title2: string;
  description: string;
  formTitle: string;
  formDescription: string;
  joiningTitle: string;
  joiningDescription: string;
  categories: string[];
  joiningOptions: string[];
};

const defaults: ContactContent = {
  eyebrow: "CONNECT WITH SKYLINE RACING",
  title1: "LET'S BUILD",
  title2: "WHAT'S NEXT.",
  description:
    "Every great journey begins with a conversation. Whether you are interested in joining our team, collaborating with us or exploring a partnership, we would love to hear from you.",
  formTitle: "Start a conversation.",
  formDescription:
    "Tell us about yourself, your ideas and how we can create something extraordinary together.",
  joiningTitle: "Become part of something bigger.",
  joiningDescription:
    "We welcome passionate individuals who want to challenge boundaries, develop their skills and contribute to the future of motorsport.",
  categories: [
    "General Enquiries",
    "Sponsorship",
    "Join Our Team",
    "Partnerships",
    "Public Entity",
    "Media & Press",
    "Volunteering",
  ],
  joiningOptions: [
    "Mechanical Engineering",
    "Electrical Engineering",
    "Software & Electronics",
    "Design & Aerodynamics",
    "Marketing & Sponsorship",
    "Media & Content",
    "Management & Operations",
    "Other",
  ],
};

function getSafeContent(data: any): ContactContent {
  if (!data || typeof data !== "object") return defaults;

  return {
    eyebrow: data.eyebrow || defaults.eyebrow,
    title1: data.title1 || defaults.title1,
    title2: data.title2 || defaults.title2,
    description: data.description || defaults.description,
    formTitle: data.formTitle || defaults.formTitle,
    formDescription:
      data.formDescription || defaults.formDescription,
    joiningTitle: data.joiningTitle || defaults.joiningTitle,
    joiningDescription:
      data.joiningDescription || defaults.joiningDescription,
    categories:
      Array.isArray(data.categories) && data.categories.length
        ? data.categories
        : defaults.categories,
    joiningOptions:
      Array.isArray(data.joiningOptions) && data.joiningOptions.length
        ? data.joiningOptions
        : Array.isArray(data.departments) && data.departments.length
          ? data.departments
          : defaults.joiningOptions,
  };
}

export default function ContactPage() {
  const [content, setContent] = useState<ContactContent>(defaults);
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState(false);

  async function handleContactSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting) return;

    const form = event.currentTarget;
    const formData = new FormData(form);

    // Quietly ignore automated submissions caught by the honeypot.
    if (String(formData.get("website") || "").trim()) {
      form.reset();
      return;
    }

    const enquiry = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim(),
      category: String(formData.get("category") || "").trim(),
      interest: String(formData.get("interest") || "").trim() || null,
      experience: String(formData.get("experience") || "").trim() || null,
      message: String(formData.get("message") || "").trim(),
      status: "New",
    };

    if (
      !enquiry.name ||
      !enquiry.email ||
      !enquiry.category ||
      !enquiry.message
    ) {
      setSubmitError(true);
      setSubmitMessage("Please complete all required fields.");
      return;
    }

    setSubmitting(true);
    setSubmitMessage("");
    setSubmitError(false);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("contact_enquiries")
        .insert(enquiry);

      if (error) {
        console.error("Contact submission error:", error);
        setSubmitError(true);
        setSubmitMessage("Unable to send your message. Please try again.");
        return;
      }

      form.reset();
      setSubmitError(false);
      setSubmitMessage("Your message has been sent successfully!");
    } catch (error) {
      console.error("Unexpected contact submission error:", error);
      setSubmitError(true);
      setSubmitMessage("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function loadContactContent() {
      try {
        const supabase = createClient();

        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "contact")
          .maybeSingle();

        if (error) {
          console.error("Contact content loading error:", error);
          return;
        }

        if (isMounted && data?.content) {
          setContent(getSafeContent(data.content));
        }
      } catch (error) {
        console.error("Contact content loading error:", error);
      }
    }

    void loadContactContent();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main id="top" className="contact-page">
      <div className="contact-background">
        <div className="background-glow" />
        <div className="background-mark">SR</div>
        <div className="background-grid" />
        <div className="background-orb" />
      </div>

      <div className="contact-container">
        {/* HERO */}

        <section className="contact-hero">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="eyebrow-line" />
              {content.eyebrow}
            </div>

            <h1>
              {content.title1}
              <span>{content.title2}</span>
            </h1>

            <p className="hero-description">
              {content.description}
            </p>

            <div className="hero-status">
              <span className="status-dot" />
              OPEN TO NEW OPPORTUNITIES
            </div>
          </div>

          <div className="hero-decoration">
            <div className="decoration-circle">
              <span>SR</span>
            </div>

            <div className="decoration-caption">
              DRIVEN BY AMBITION.
              <br />
              BUILT THROUGH TEAMWORK.
            </div>
          </div>
        </section>

        {/* CONTACT SECTION */}

        <section className="contact-layout">
          <aside className="contact-information">
            <div className="section-label">
              LET'S CONNECT
            </div>

            <h2>
              Make your
              <br />
              <span>move.</span>
            </h2>

            <p className="information-description">
              Great things happen when ambitious people
              come together. Tell us what you have in mind.
            </p>

            <div className="information-divider" />

            <div className="information-highlight">
              <div className="highlight-icon">↗</div>

              <div>
                <h3>Ideas start here.</h3>

                <p>
                  Every collaboration, opportunity and
                  new journey starts with a conversation.
                </p>
              </div>
            </div>

            <div className="join-card">
              <div className="join-card-glow" />

              <span className="join-tag">
                BE PART OF THE JOURNEY
              </span>

              <h3>{content.joiningTitle}</h3>

              <p>{content.joiningDescription}</p>

              <div className="join-card-bottom">
                <span>APPLICATIONS WELCOME</span>
                <span className="join-arrow">↗</span>
              </div>
            </div>
          </aside>

          {/* CONTACT FORM */}

          <div className="form-panel">
            <div className="form-heading">
              <div>
                <div className="section-label">
                  YOUR MESSAGE
                </div>

                <h2>{content.formTitle}</h2>

                <p>{content.formDescription}</p>
              </div>

              <div className="form-decoration">SR</div>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="contact-form"
            >
              <div className="form-grid">
                <label>
                  <span>
                    FULL NAME <b>*</b>
                  </span>

                  <input
                    type="text"
                    name="name"
                    placeholder="Your full name"
                    autoComplete="name"
                    required
                    maxLength={120}
                  />
                </label>

                <label>
                  <span>
                    EMAIL ADDRESS <b>*</b>
                  </span>

                  <input
                    type="email"
                    name="email"
                    placeholder="Your email address"
                    autoComplete="email"
                    required
                    maxLength={254}
                  />
                </label>

                <label className="full-width">
                  <span>
                    HOW CAN WE HELP? <b>*</b>
                  </span>

                  <select
                    name="category"
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Select an enquiry type
                    </option>

                    {content.categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="full-width">
                  <span>AREA OF INTEREST</span>

                  <select name="interest" defaultValue="">
                    <option value="">
                      Select an area of interest
                    </option>

                    {content.joiningOptions.map((department) => (
                      <option
                        key={department}
                        value={department}
                      >
                        {department}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="full-width">
                  <span>YOUR BACKGROUND</span>

                  <input
                    type="text"
                    name="experience"
                    placeholder="Student, professional, beginner, etc."
                    maxLength={200}
                  />
                </label>

                <label className="full-width">
                  <span>
                    YOUR MESSAGE <b>*</b>
                  </span>

                  <textarea
                    name="message"
                    placeholder="Tell us about your ideas, ambitions or how you would like to work with us..."
                    rows={5}
                    required
                    maxLength={5000}
                  />
                </label>
              </div>

              {/* HONEYPOT */}

              <div className="form-trap" aria-hidden="true">
                <label>
                  Leave this field empty

                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                  />
                </label>
              </div>

              <div className="form-footer">
                <p>
                  Your information is kept private and
                  will only be used to respond to your enquiry.
                </p>

                <button
                  type="submit"
                  className="submit-button"
                  disabled={submitting}
                >
                  <span>{submitting ? "SENDING..." : "SEND MESSAGE"}</span>
                  <span className="submit-arrow">
                    {submitting ? "…" : "↗"}
                  </span>
                </button>
              </div>

              {submitMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  style={{
                    marginTop: "18px",
                    color: submitError ? "#ff8585" : "#20ff55",
                    fontSize: "12px",
                    lineHeight: 1.7,
                  }}
                >
                  {submitMessage}
                </p>
              )}
            </form>

            <div className="form-bottom-note">
              <span className="status-dot" />
              WE LOOK FORWARD TO HEARING FROM YOU.
            </div>
          </div>
        </section>

        {/* JOINING SECTION */}

        <section className="joining-section">
          <div className="joining-top">
            <div>
              <div className="section-label">
                YOUR PLACE ON THE GRID
              </div>

              <h2>
                More than a team.
                <br />
                <span>A shared ambition.</span>
              </h2>
            </div>

            <p>
              You don't need years of experience to get
              involved. Curiosity, commitment and a
              willingness to learn matter.
            </p>
          </div>

          <div className="joining-grid">
            {[
              {
                title: "Engineering",
                text: "Help develop, build and improve the machines that take us forward.",
              },
              {
                title: "Technology",
                text: "Work on electronics, software, data and technical innovation.",
              },
              {
                title: "Creative",
                text: "Shape our identity through design, media and storytelling.",
              },
              {
                title: "Operations",
                text: "Support planning, logistics, management and coordination.",
              },
            ].map((item) => (
              <article
                className="joining-card"
                key={item.title}
              >
                <div className="joining-card-icon">↗</div>

                <h3>{item.title}</h3>

                <p>{item.text}</p>

                <div className="joining-card-line" />
              </article>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}

        <section className="final-cta">
          <div>
            <span className="section-label">
              THE NEXT CHAPTER
            </span>

            <h2>
              Let's make
              <span> it happen.</span>
            </h2>

            <p>
              One conversation can lead to something extraordinary.
            </p>
          </div>

          <a
            href="#top"
            className="back-to-top"
          >
            BACK TO TOP
            <span>↑</span>
          </a>
        </section>

        {/* FOOTER */}

        <footer className="contact-footer">
          <div className="footer-brand">
            <strong>SR</strong>
            <span>SKYLINE RACING</span>
          </div>

          <p>
            Driven by ambition. Built through teamwork.
          </p>

          <span className="footer-copy">
            © SKYLINE RACING
          </span>
        </footer>
      </div>

      {/* STYLES */}

      <style>{`
        * {
          box-sizing: border-box;
        }

        .contact-page {
          position: relative;
          min-height: 100vh;
          overflow: hidden;
          background: #050807;
          color: #f2f7f3;
          font-family: Arial, Helvetica, sans-serif;
          scroll-behavior: smooth;
        }

        .contact-background {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
          background:
            radial-gradient(
              ellipse at 80% 25%,
              rgba(0,255,75,.13),
              transparent 45%
            ),
            linear-gradient(
              135deg,
              #050807,
              #09140d 55%,
              #050807
            );
        }

        .background-glow {
          position: absolute;
          width: 700px;
          height: 700px;
          top: 5%;
          right: -250px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(0,255,75,.10) 0%,
            rgba(0,255,75,.035) 42%,
            transparent 72%
          );
        }

        .background-mark {
          position: absolute;
          top: 100px;
          right: -40px;
          font-size: clamp(280px,48vw,700px);
          line-height: .8;
          font-weight: 1000;
          letter-spacing: -65px;
          color: rgba(255,255,255,.018);
          user-select: none;
        }

        .background-grid {
          position: absolute;
          inset: 0;
          opacity: .12;
          background-image:
            linear-gradient(
              rgba(255,255,255,.035) 1px,
              transparent 1px
            ),
            linear-gradient(
              90deg,
              rgba(255,255,255,.035) 1px,
              transparent 1px
            );
          background-size: 75px 75px;
          mask-image: linear-gradient(
            to bottom,
            black,
            transparent 85%
          );
        }

        .background-orb {
          position: absolute;
          bottom: -350px;
          left: -250px;
          width: 650px;
          height: 650px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(0,255,75,.09) 0%,
            rgba(0,255,75,.025) 45%,
            transparent 72%
          );
        }

        .contact-container {
          position: relative;
          z-index: 1;
          width: min(1250px,calc(100% - 64px));
          margin: auto;
          padding-top: 80px;
        }

        .contact-hero {
          min-height: 430px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 50px;
          padding: 35px 0 75px;
          border-bottom: 1px solid rgba(255,255,255,.11);
        }

        .hero-content {
          max-width: 850px;
        }

        .eyebrow,
        .section-label {
          display: flex;
          align-items: center;
          gap: 12px;
          color: #62ff83;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
        }

        .eyebrow-line {
          width: 30px;
          height: 2px;
          background: #20ff55;
        }

        .contact-hero h1 {
          margin: 30px 0 25px;
          font-size: clamp(55px,8vw,105px);
          line-height: .95;
          letter-spacing: -6px;
          font-weight: 950;
        }

        .contact-hero h1 span {
          display: block;
          color: #20ff55;
        }

        .hero-description {
          max-width: 600px;
          color: #aab9ad;
          font-size: 15px;
          line-height: 1.9;
        }

        .hero-status {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 35px;
          color: #d8e4da;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          display: inline-block;
          flex-shrink: 0;
          border-radius: 50%;
          background: #20ff55;
          box-shadow: 0 0 15px rgba(32,255,85,.7);
        }

        .hero-decoration {
          display: grid;
          justify-items: center;
          gap: 25px;
          min-width: 220px;
        }

        .decoration-circle {
          width: 180px;
          height: 180px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(32,255,85,.3);
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(32,255,85,.12),
            rgba(32,255,85,.015) 65%
          );
          box-shadow:
            0 0 70px rgba(32,255,85,.08),
            inset 0 0 50px rgba(32,255,85,.06);
        }

        .decoration-circle span {
          font-size: 75px;
          font-weight: 950;
          letter-spacing: -9px;
          color: #20ff55;
        }

        .decoration-caption {
          color: #87968a;
          text-align: center;
          font-size: 9px;
          line-height: 2;
          letter-spacing: 2px;
          font-weight: 800;
        }

        .contact-layout {
          display: grid;
          grid-template-columns: .85fr 1.15fr;
          gap: 65px;
          padding: 90px 0;
        }

        .contact-information {
          padding-top: 12px;
        }

        .contact-information h2 {
          margin: 25px 0;
          font-size: clamp(48px,5vw,70px);
          line-height: .98;
          letter-spacing: -4px;
          font-weight: 950;
        }

        .contact-information h2 span {
          color: #20ff55;
        }

        .information-description {
          max-width: 400px;
          color: #aab9ad;
          font-size: 14px;
          line-height: 1.9;
        }

        .information-divider {
          width: 100%;
          height: 1px;
          margin: 35px 0;
          background: rgba(255,255,255,.12);
        }

        .information-highlight {
          display: flex;
          align-items: flex-start;
          gap: 18px;
        }

        .highlight-icon {
          width: 45px;
          height: 45px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border: 1px solid rgba(32,255,85,.25);
          background: rgba(32,255,85,.08);
          color: #20ff55;
          font-size: 22px;
        }

        .information-highlight h3 {
          margin: 2px 0 8px;
          font-size: 16px;
        }

        .information-highlight p {
          max-width: 300px;
          margin: 0;
          color: #8d9d91;
          font-size: 12px;
          line-height: 1.8;
        }

        .join-card {
          position: relative;
          overflow: hidden;
          margin-top: 55px;
          padding: 30px;
          border: 1px solid rgba(32,255,85,.23);
          background:
            linear-gradient(
              135deg,
              rgba(32,255,85,.12),
              transparent 75%
            ),
            rgba(5,13,8,.8);
        }

        .join-card-glow {
          position: absolute;
          width: 200px;
          height: 200px;
          top: -120px;
          right: -80px;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(32,255,85,.14) 0%,
            rgba(32,255,85,.04) 48%,
            transparent 75%
          );
        }

        .join-tag {
          position: relative;
          color: #62ff83;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .join-card h3 {
          position: relative;
          margin: 25px 0 12px;
          font-size: 27px;
          line-height: 1.2;
          letter-spacing: -1px;
        }

        .join-card > p {
          position: relative;
          color: #aab9ad;
          font-size: 12px;
          line-height: 1.9;
        }

        .join-card-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid rgba(255,255,255,.1);
          color: #c7d4ca;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .join-arrow {
          color: #20ff55;
          font-size: 23px;
        }

        .form-panel {
          padding: 40px;
          border: 1px solid rgba(255,255,255,.12);
          background: rgba(8,15,10,.78);
          box-shadow: 0 20px 65px rgba(0,0,0,.24);
        }

        .form-heading {
          display: flex;
          justify-content: space-between;
          gap: 20px;
          padding-bottom: 30px;
          border-bottom: 1px solid rgba(255,255,255,.1);
        }

        .form-heading h2 {
          margin: 18px 0 10px;
          font-size: 34px;
          letter-spacing: -1.5px;
        }

        .form-heading p {
          max-width: 420px;
          margin: 0;
          color: #98a99d;
          font-size: 12px;
          line-height: 1.9;
        }

        .form-decoration {
          color: rgba(32,255,85,.12);
          font-size: 55px;
          font-weight: 950;
          letter-spacing: -6px;
        }

        .contact-form {
          padding-top: 30px;
        }

        .form-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 25px 18px;
        }

        .contact-form label {
          display: block;
          min-width: 0;
        }

        .contact-form label > span {
          display: block;
          margin-bottom: 11px;
          color: #d8e4da;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .contact-form label b {
          color: #20ff55;
        }

        .contact-form input,
        .contact-form select,
        .contact-form textarea {
          width: 100%;
          min-height: 53px;
          padding: 15px;
          outline: none;
          border: 1px solid rgba(255,255,255,.12);
          border-radius: 0;
          background: rgba(255,255,255,.035);
          color: #f2f7f3;
          font: inherit;
          font-size: 12px;
          transition: .25s ease;
        }

        .contact-form input::placeholder,
        .contact-form textarea::placeholder {
          color: #718075;
        }

        .contact-form select {
          color-scheme: dark;
        }

        .contact-form select option {
          background: #09110c;
          color: white;
        }

        .contact-form input:focus,
        .contact-form select:focus,
        .contact-form textarea:focus {
          border-color: #20ff55;
          background: rgba(32,255,85,.045);
          box-shadow: 0 0 20px rgba(32,255,85,.06);
        }

        .contact-form textarea {
          min-height: 145px;
          resize: vertical;
        }

        .full-width {
          grid-column: 1 / -1;
        }

        .form-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-top: 30px;
        }

        .form-footer p {
          max-width: 260px;
          color: #829389;
          font-size: 10px;
          line-height: 1.8;
        }

        .submit-button {
          min-height: 55px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 35px;
          padding: 0 22px;
          border: 1px solid #20ff55;
          background: #20ff55;
          color: #041007;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.3px;
          cursor: pointer;
          transition: .3s ease;
        }

        .submit-button:hover:not(:disabled) {
          background: transparent;
          color: #20ff55;
          box-shadow: 0 0 25px rgba(32,255,85,.15);
        }

        .submit-button:disabled {
          opacity: .65;
          cursor: wait;
        }

        .submit-arrow {
          font-size: 20px;
        }

        .form-bottom-note {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-top: 30px;
          padding-top: 22px;
          border-top: 1px solid rgba(255,255,255,.1);
          color: #829389;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .form-trap {
          position: absolute;
          left: -10000px;
          width: 1px;
          height: 1px;
          overflow: hidden;
        }

        .joining-section {
          padding: 80px 0;
          border-top: 1px solid rgba(255,255,255,.12);
        }

        .joining-top {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 40px;
          margin-bottom: 45px;
        }

        .joining-top h2 {
          margin: 20px 0 0;
          font-size: clamp(38px,5vw,65px);
          line-height: 1.05;
          letter-spacing: -3px;
        }

        .joining-top h2 span {
          color: #20ff55;
        }

        .joining-top > p {
          max-width: 390px;
          color: #aab9ad;
          font-size: 13px;
          line-height: 1.9;
        }

        .joining-grid {
          display: grid;
          grid-template-columns: repeat(4,1fr);
          border: 1px solid rgba(255,255,255,.12);
        }

        .joining-card {
          min-height: 225px;
          padding: 30px 25px;
          border-right: 1px solid rgba(255,255,255,.12);
          background: rgba(5,12,8,.4);
          transition: .3s ease;
        }

        .joining-card:last-child {
          border-right: 0;
        }

        .joining-card:hover {
          background: rgba(32,255,85,.07);
          transform: translateY(-5px);
        }

        .joining-card-icon {
          color: #20ff55;
          font-size: 24px;
        }

        .joining-card h3 {
          margin: 30px 0 12px;
          font-size: 20px;
        }

        .joining-card p {
          color: #9eafa3;
          font-size: 11px;
          line-height: 1.9;
        }

        .joining-card-line {
          width: 35px;
          height: 2px;
          margin-top: 25px;
          background: #20ff55;
          transition: width .3s ease;
        }

        .joining-card:hover .joining-card-line {
          width: 70px;
        }

        .final-cta {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 30px;
          padding: 65px 45px;
          border: 1px solid rgba(32,255,85,.2);
          background:
            radial-gradient(
              ellipse at 80% 50%,
              rgba(32,255,85,.13),
              transparent 60%
            ),
            rgba(7,15,9,.8);
        }

        .final-cta h2 {
          margin: 20px 0 12px;
          font-size: clamp(38px,5vw,65px);
          letter-spacing: -3px;
        }

        .final-cta h2 span {
          color: #20ff55;
        }

        .final-cta p {
          color: #9eafa3;
          font-size: 13px;
        }

        .back-to-top {
          display: flex;
          align-items: center;
          gap: 18px;
          padding: 16px 20px;
          border: 1px solid rgba(32,255,85,.35);
          color: #20ff55;
          text-decoration: none;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
          transition: .3s ease;
        }

        .back-to-top:hover {
          background: #20ff55;
          color: #041007;
        }

        .back-to-top span {
          font-size: 20px;
        }

        .contact-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding: 35px 0;
          border-top: 1px solid rgba(255,255,255,.12);
          margin-top: 65px;
        }

        .footer-brand {
          display: flex;
          align-items: center;
          gap: 13px;
        }

        .footer-brand strong {
          color: #20ff55;
          font-size: 32px;
          font-weight: 950;
          letter-spacing: -4px;
        }

        .footer-brand span,
        .footer-copy {
          color: #a1b1a6;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .contact-footer > p {
          color: #819187;
          font-size: 11px;
        }

        @media (max-width: 1000px) {
          .hero-decoration {
            display: none;
          }

          .contact-layout {
            grid-template-columns: 1fr;
            gap: 55px;
          }

          .contact-information {
            max-width: 700px;
          }

          .joining-grid {
            grid-template-columns: repeat(2,1fr);
          }

          .joining-card:nth-child(2) {
            border-right: 0;
          }

          .joining-card:nth-child(-n+2) {
            border-bottom: 1px solid rgba(255,255,255,.12);
          }
        }

        @media (max-width: 600px) {
          .contact-container {
            width: calc(100% - 36px);
            padding-top: 45px;
          }

          .contact-hero {
            min-height: auto;
            padding: 35px 0 55px;
          }

          .contact-hero h1 {
            font-size: clamp(47px,12vw,68px);
            letter-spacing: -3px;
          }

          .hero-description {
            font-size: 13px;
          }

          .contact-layout {
            padding: 60px 0;
          }

          .contact-information h2 {
            font-size: 52px;
          }

          .form-panel {
            padding: 25px 18px;
          }

          .form-heading h2 {
            font-size: 27px;
          }

          .form-decoration {
            font-size: 35px;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .full-width {
            grid-column: auto;
          }

          .form-footer {
            align-items: stretch;
            flex-direction: column;
          }

          .form-footer p {
            max-width: 100%;
          }

          .submit-button {
            width: 100%;
          }

          .joining-top {
            align-items: flex-start;
            flex-direction: column;
          }

          .joining-top h2 {
            font-size: 42px;
          }

          .joining-grid {
            grid-template-columns: 1fr;
          }

          .joining-card {
            min-height: 175px;
            border-right: 0;
            border-bottom: 1px solid rgba(255,255,255,.12);
          }

          .joining-card:last-child {
            border-bottom: 0;
          }

          .final-cta {
            align-items: flex-start;
            flex-direction: column;
            padding: 35px 22px;
          }

          .final-cta h2 {
            font-size: 42px;
          }

          .contact-footer {
            align-items: flex-start;
            flex-direction: column;
            margin-top: 45px;
          }

          .contact-footer > p {
            margin: 0;
          }
        }


        /* Subtle depth interactions */
        .contact-information,
        .form-panel,
        .join-card,
        .final-cta,
        .joining-card,
        .information-highlight,
        .decoration-circle {
          transform-style: preserve-3d;
          backface-visibility: hidden;
        }

        .form-panel,
        .join-card,
        .final-cta {
          transition:
            transform .35s cubic-bezier(.2,.75,.25,1),
            box-shadow .35s ease,
            border-color .35s ease;
        }

        .form-panel {
          box-shadow:
            0 22px 65px rgba(0,0,0,.28),
            0 5px 18px rgba(0,0,0,.18);
        }

        .joining-card {
          position: relative;
          transition:
            transform .35s cubic-bezier(.2,.75,.25,1),
            background .3s ease,
            box-shadow .35s ease;
          will-change: transform;
        }

        .joining-card:hover {
          transform: translateY(-8px) scale(1.015);
          z-index: 2;
          box-shadow: 0 18px 35px rgba(0,0,0,.3);
        }

        .join-card {
          box-shadow: 0 16px 38px rgba(0,0,0,.22);
          will-change: transform;
        }

        .information-highlight {
          transition: transform .3s ease;
        }

        .highlight-icon {
          transition:
            transform .3s ease,
            box-shadow .3s ease,
            background .3s ease;
        }

        .submit-button,
        .back-to-top {
          transform: translateZ(0);
          transition:
            transform .25s ease,
            box-shadow .25s ease,
            background .3s ease,
            color .3s ease;
        }

        @media (hover: hover) and (pointer: fine) {
          .form-panel:hover {
            transform: translateY(-5px);
            border-color: rgba(32,255,85,.22);
            box-shadow:
              0 30px 75px rgba(0,0,0,.36),
              0 0 28px rgba(32,255,85,.045);
          }

          .join-card:hover {
            transform: perspective(1000px) translateY(-7px) rotateX(1deg);
            border-color: rgba(32,255,85,.42);
            box-shadow: 0 25px 55px rgba(0,0,0,.35);
          }

          .information-highlight:hover {
            transform: translateX(5px);
          }

          .information-highlight:hover .highlight-icon {
            transform: translateY(-3px) scale(1.06);
            background: rgba(32,255,85,.14);
            box-shadow: 0 9px 22px rgba(32,255,85,.12);
          }

          .final-cta:hover {
            transform: translateY(-4px);
            border-color: rgba(32,255,85,.38);
            box-shadow: 0 22px 48px rgba(0,0,0,.28);
          }

          .submit-button:hover:not(:disabled),
          .back-to-top:hover {
            transform: translateY(-3px);
            box-shadow: 0 12px 26px rgba(32,255,85,.16);
          }

          .decoration-circle {
            transition: transform .4s ease, box-shadow .4s ease;
          }

          .decoration-circle:hover {
            transform: perspective(700px) rotateY(-8deg) scale(1.045);
            box-shadow:
              0 15px 55px rgba(32,255,85,.12),
              inset 0 0 55px rgba(32,255,85,.08);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .form-panel,
          .join-card,
          .final-cta,
          .joining-card,
          .information-highlight,
          .highlight-icon,
          .submit-button,
          .back-to-top,
          .decoration-circle {
            transform: none !important;
            will-change: auto !important;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: .01ms !important;
            transition-duration: .01ms !important;
          }
        }
      `}</style>
    </main>
  );
}