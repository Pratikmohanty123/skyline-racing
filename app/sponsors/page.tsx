import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
    "Great engineering needs great partners. Join Skyline Racing in developing the future of electric motorsport, engineering excellence and innovation.",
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

function safeContent(saved: any): SponsorContent {
  if (!saved || typeof saved !== "object") {
    return defaults;
  }

  return {
    eyebrow:
      typeof saved.eyebrow === "string"
        ? saved.eyebrow
        : defaults.eyebrow,

    title1:
      typeof saved.title1 === "string"
        ? saved.title1
        : defaults.title1,

    title2:
      typeof saved.title2 === "string"
        ? saved.title2
        : defaults.title2,

    description:
      typeof saved.description === "string"
        ? saved.description
        : defaults.description,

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
      ? saved.benefits.filter(
          (item: unknown) => typeof item === "string"
        )
      : defaults.benefits,

    packages: Array.isArray(saved.packages)
      ? saved.packages.filter(
          (item: unknown) => typeof item === "string"
        )
      : defaults.packages,

    sponsors: Array.isArray(saved.sponsors)
      ? saved.sponsors.filter(
          (item: unknown) =>
            typeof item === "string" && item.trim().length > 0
        )
      : defaults.sponsors,
  };
}

function SponsorsLoading() {
  return (
    <main className="sponsor-loading">
      <div className="loading-content">
        <span className="loading-symbol">SR</span>
        <span>LOADING SKYLINE RACING</span>
      </div>

      <style>{`
        .sponsor-loading {
          min-height: 70svh;
          display: grid;
          place-items: center;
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
            linear-gradient(135deg, #050807 0%, #07100a 48%, #050807 100%);
          color: #20ff55;
          font-family: Arial, Helvetica, sans-serif;
        }

        .loading-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
        }

        .loading-symbol {
          font-size: 36px;
          font-weight: 950;
          letter-spacing: -3px;
        }
      `}</style>
    </main>
  );
}

export default function SponsorsPage() {
  return (
    <Suspense fallback={<SponsorsLoading />}>
      <SponsorsContent />
    </Suspense>
  );
}

async function SponsorsContent() {
  await connection();

  const supabase = await createClient();

  let savedContent: unknown = null;

  try {
    const { data, error } = await supabase
      .from("site_content")
      .select("content")
      .eq("id", "sponsors")
      .maybeSingle();

    if (error) {
      // PostgREST errors can appear as {} in some Next.js server logs.
      // Log their individual fields so the actual Supabase cause is visible.
      console.error("Sponsors content loading error:", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
      });
    } else {
      savedContent = data?.content ?? null;
    }
  } catch (error: unknown) {
    console.error(
      "Sponsors content request failed:",
      error instanceof Error ? error.message : String(error),
    );
  }

  // Keep the public page available with its default design/content if
  // Supabase is temporarily unavailable or the public read is denied.
  const content = safeContent(savedContent);

  return (
    <main className="sponsor-page">

      {/* BACKGROUND EFFECTS */}

      <div className="sponsor-glow sponsor-glow-one" />
      <div className="sponsor-glow sponsor-glow-two" />

      <div className="background-watermark">
        SR
      </div>

      {/* HERO SECTION */}

      <section className="main-content">

        <div className="left-content">

          <div className="eyebrow">
            <span className="eyebrow-line" />
            {content.eyebrow}
          </div>

          <div className="hero-heading">

            <h1>
              {content.title1}
              <br />
              <span>{content.title2}</span>
            </h1>

            <div className="heading-decoration">
              <span />
              <span />
              <span />
            </div>

          </div>

          <p className="description">
            {content.description}
          </p>

          <a
            href={`mailto:${content.contactEmail}`}
            className="contact-button"
          >
            <span>BECOME A PARTNER</span>
            <span className="button-arrow">↗</span>
          </a>

          <div className="hero-caption">
            <span className="caption-dot" />
            BUILT ON ENGINEERING. DRIVEN BY INNOVATION.
          </div>

        </div>

        {/* PARTNERSHIP BENEFITS */}

        <div className="right-content">

          <div className="section-heading">

            <div className="section-label">
              <span className="section-number">01</span>
              <span>{content.sectionEyebrow}</span>
            </div>

            <h2>
              {content.sectionTitle1}
              <br />
              <span>{content.sectionTitle2}</span>
            </h2>

            <p className="section-description">
              Together, we create opportunities, build connections
              and push engineering forward.
            </p>

          </div>

          <div className="benefit-list">

            {content.benefits.map((benefit, index) => (
              <div
                className="benefit"
                key={`${benefit}-${index}`}
              >

                <span className="benefit-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <h3>{benefit}</h3>

                <span className="arrow">↗</span>

              </div>
            ))}

          </div>

          {/* PARTNERSHIP LEVELS */}

          <div className="package-info">

            <div className="package-heading">
              <span className="package-indicator" />
              PARTNERSHIP LEVELS
            </div>

            <div className="package-list">

              {content.packages.map((item, index) => (
                <div
                  className="package-item"
                  key={`${item}-${index}`}
                >
                  <span className="package-index">
                    0{index + 1}
                  </span>

                  <strong>{item}</strong>
                </div>
              ))}

            </div>

          </div>

        </div>

      </section>

      {/* SPONSOR MARQUEE */}

      <section className="sponsor-section">

        <div className="sponsor-heading">

          <div className="sponsor-heading-left">

            <span className="section-number">02</span>

            <div>
              <span className="sponsor-overline">
                OUR PARTNERS
              </span>

              <h2>
                POWERED BY GREAT PARTNERS.
              </h2>
            </div>

          </div>

          <span className="sponsor-heading-right">
            TOGETHER WE MOVE FORWARD <span>↗</span>
          </span>

        </div>

        <div className="marquee">

          {content.sponsors.length > 0 ? (
            <div className="marquee-track">

              {[...content.sponsors, ...content.sponsors].map(
                (sponsor, index) => (
                  <div
                    className="sponsor-item"
                    key={`${sponsor}-${index}`}
                  >

                    <span className="sponsor-star">✳</span>

                    <span className="sponsor-name">
                      {sponsor}
                    </span>

                    <span className="sponsor-separator" />

                  </div>
                )
              )}

            </div>
          ) : (
            <div className="no-sponsors">
              OUR PARTNERS WILL BE ANNOUNCED SOON.
            </div>
          )}

        </div>

      </section>

      {/* FOOTER */}

      <footer className="bottom-bar">

        <div className="footer-brand">
          <span className="footer-logo">SR</span>

          <div>
            <strong>SKYLINE RACING</strong>
            <span>ENGINEERING THE FUTURE</span>
          </div>
        </div>

        <span className="footer-center">
          ENGINEERED FOR PERFORMANCE.
        </span>

        <a href={`mailto:${content.contactEmail}`}>
          LET'S CONNECT <span>↗</span>
        </a>

      </footer>

      {/* PAGE STYLES */}

      <style>{`

        .sponsor-page,
        .sponsor-page * {
          box-sizing: border-box;
        }

        .sponsor-page {
          position: relative;
          isolation: isolate;
          width: 100%;
          min-height: calc(100svh - 76px);
          overflow: hidden;

          padding: clamp(35px, 5vh, 65px) clamp(5%, 8vw, 10%) 22px;

          display: flex;
          flex-direction: column;

          color: #f4f8f4;
          font-family: Arial, Helvetica, sans-serif;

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

        /* BACKGROUND DETAILS */

        .sponsor-glow {
          position: absolute;
          pointer-events: none;
          z-index: -1;
          border-radius: 50%;
          filter: blur(100px);
        }

        .sponsor-glow-one {
          width: 300px;
          height: 300px;
          top: 0;
          right: -100px;
          background: rgba(0, 255, 65, 0.08);
        }

        .sponsor-glow-two {
          width: 250px;
          height: 250px;
          bottom: 100px;
          left: -120px;
          background: rgba(0, 255, 65, 0.07);
        }

        .background-watermark {
          position: absolute;
          z-index: -1;
          top: 25%;
          left: 34%;
          font-size: clamp(200px, 30vw, 420px);
          font-weight: 950;
          letter-spacing: -30px;
          line-height: 1;
          color: rgba(255, 255, 255, 0.018);
          pointer-events: none;
          user-select: none;
        }

        /* MAIN LAYOUT */

        .main-content {
          position: relative;
          z-index: 1;
          flex: 1;

          display: grid;
          grid-template-columns: 1.08fr 0.92fr;

          align-items: center;
          gap: clamp(45px, 8vw, 120px);

          padding: 15px 0 45px;
        }

        /* HERO LEFT */

        .left-content {
          max-width: 650px;
          animation: sponsorFadeIn 0.8s ease both;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 13px;

          color: #c1d0c4;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
          line-height: 1.7;
        }

        .eyebrow-line {
          display: inline-block;
          width: 30px;
          height: 2px;
          background: #20ff55;
          box-shadow: 0 0 12px rgba(32, 255, 85, 0.7);
        }

        .hero-heading {
          position: relative;
          margin-top: 32px;
        }

        .left-content h1 {
          margin: 0;

          font-size: clamp(55px, 7.3vw, 108px);
          line-height: 0.91;
          letter-spacing: -0.075em;
          font-weight: 950;

          color: #f5f8f5;
        }

        .left-content h1 span {
          color: #20ff55;
          text-shadow: 0 0 35px rgba(32, 255, 85, 0.12);
        }

        .heading-decoration {
          display: flex;
          align-items: center;
          gap: 5px;
          margin-top: 23px;
        }

        .heading-decoration span {
          display: block;
          width: 35px;
          height: 3px;
          background: #20ff55;
          transform: skewX(-35deg);
        }

        .heading-decoration span:nth-child(2) {
          width: 18px;
          opacity: 0.55;
        }

        .heading-decoration span:nth-child(3) {
          width: 9px;
          opacity: 0.3;
        }

        .description {
          max-width: 450px;
          margin: 27px 0 30px;

          color: #a5b2a8;
          font-size: clamp(13px, 1.05vw, 15px);
          line-height: 1.95;
          font-weight: 400;
        }

        /* CTA BUTTON */

        .contact-button {
          display: inline-flex;
          align-items: center;
          justify-content: space-between;
          gap: 45px;

          min-width: 220px;
          padding: 16px 19px;

          background: #20ff55;
          color: #041007;

          text-decoration: none;
          font-size: 10px;
          font-weight: 950;
          letter-spacing: 1.5px;

          border: 1px solid #20ff55;

          transition:
            background 0.3s ease,
            color 0.3s ease,
            transform 0.3s ease,
            box-shadow 0.3s ease;
        }

        .contact-button:hover {
          background: transparent;
          color: #20ff55;
          transform: translateY(-4px);
          box-shadow: 0 10px 35px rgba(32, 255, 85, 0.12);
        }

        .button-arrow {
          font-size: 17px;
          font-weight: 400;
        }

        .hero-caption {
          display: flex;
          align-items: center;
          gap: 10px;

          margin-top: 37px;

          color: #718077;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.8px;
        }

        .caption-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #20ff55;
          box-shadow: 0 0 10px rgba(32, 255, 85, 0.8);
        }

        /* RIGHT CONTENT */

        .right-content {
          position: relative;
          padding-left: clamp(25px, 4vw, 55px);
          border-left: 1px solid rgba(130, 160, 135, 0.25);
          animation: sponsorFadeIn 0.9s ease 0.1s both;
        }

        .section-label {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .section-number {
          display: inline-flex;
          align-items: center;
          justify-content: center;

          width: 27px;
          height: 27px;

          border: 1px solid rgba(32, 255, 85, 0.45);
          color: #20ff55;

          font-size: 9px;
          font-weight: 900;
        }

        .section-label > span:last-child {
          color: #a9b7ac;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .section-heading h2 {
          margin: 23px 0 12px;

          font-size: clamp(34px, 4vw, 55px);
          line-height: 0.98;
          letter-spacing: -0.065em;
          font-weight: 950;
        }

        .section-heading h2 span {
          color: #20ff55;
        }

        .section-description {
          max-width: 370px;
          margin: 15px 0 25px;

          color: #849188;
          font-size: 12px;
          line-height: 1.8;
        }

        /* BENEFITS */

        .benefit-list {
          border-top: 1px solid rgba(130, 160, 135, 0.25);
        }

        .benefit {
          display: grid;
          grid-template-columns: 38px 1fr 25px;
          align-items: center;
          gap: 10px;

          padding: 16px 0;

          border-bottom: 1px solid rgba(130, 160, 135, 0.2);

          transition:
            padding 0.25s ease,
            background 0.25s ease;
        }

        .benefit:hover {
          padding-left: 9px;
          padding-right: 9px;
          background: rgba(32, 255, 85, 0.035);
        }

        .benefit-number {
          color: #20ff55;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .benefit h3 {
          margin: 0;
          color: #e7eee8;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.2px;
        }

        .arrow {
          color: #20ff55;
          font-size: 15px;
          text-align: right;
          transition: transform 0.25s ease;
        }

        .benefit:hover .arrow {
          transform: translate(3px, -3px);
        }

        /* PARTNERSHIP PACKAGES */

        .package-info {
          margin-top: 28px;
        }

        .package-heading {
          display: flex;
          align-items: center;
          gap: 10px;

          color: #89978d;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .package-indicator {
          width: 7px;
          height: 7px;
          background: #20ff55;
          border-radius: 50%;
          box-shadow: 0 0 10px rgba(32, 255, 85, 0.5);
        }

        .package-list {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          margin-top: 15px;
        }

        .package-item {
          display: flex;
          align-items: center;
          gap: 11px;

          padding: 11px 15px;

          border: 1px solid rgba(130, 160, 135, 0.25);
          background: rgba(5, 12, 7, 0.4);

          transition: 0.25s ease;
        }

        .package-item:hover {
          border-color: #20ff55;
          background: rgba(32, 255, 85, 0.07);
          transform: translateY(-2px);
        }

        .package-index {
          color: #647369;
          font-size: 9px;
          font-weight: 700;
        }

        .package-item strong {
          color: #20ff55;
          font-size: 10px;
          letter-spacing: 1.3px;
        }

        /* SPONSOR SECTION */

        .sponsor-section {
          position: relative;
          z-index: 1;

          flex-shrink: 0;
          overflow: hidden;

          padding: 23px 0 19px;

          border-top: 1px solid rgba(130, 160, 135, 0.24);
        }

        .sponsor-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;

          margin-bottom: 20px;
        }

        .sponsor-heading-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .sponsor-overline {
          display: block;
          margin-bottom: 5px;

          color: #20ff55;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .sponsor-heading h2 {
          margin: 0;

          color: #f0f5f1;
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 1.2px;
        }

        .sponsor-heading-right {
          color: #78867c;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.4px;
        }

        .sponsor-heading-right span {
          color: #20ff55;
          margin-left: 5px;
        }

        /* MARQUEE */

        .marquee {
          width: 100%;
          overflow: hidden;

          mask-image: linear-gradient(
            to right,
            transparent,
            black 5%,
            black 95%,
            transparent
          );
        }

        .marquee-track {
          display: flex;
          width: max-content;
          animation: moveSponsors 35s linear infinite;
          will-change: transform;
        }

        .marquee:hover .marquee-track {
          animation-play-state: paused;
        }

        .sponsor-item {
          display: flex;
          align-items: center;
          gap: 17px;

          padding: 12px 28px;

          white-space: nowrap;
          border-right: 1px solid rgba(130, 160, 135, 0.2);
        }

        .sponsor-star {
          color: #20ff55;
          font-size: 15px;
        }

        .sponsor-name {
          color: #dce5de;
          font-size: 15px;
          font-weight: 800;
          letter-spacing: 0.3px;
        }

        .sponsor-separator {
          display: block;
          width: 22px;
          height: 1px;
          background: rgba(32, 255, 85, 0.5);
        }

        .no-sponsors {
          padding: 20px 0;

          color: #9aa79e;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
        }

        @keyframes moveSponsors {
          from {
            transform: translateX(0);
          }

          to {
            transform: translateX(-50%);
          }
        }

        /* FOOTER */

        .bottom-bar {
          position: relative;
          z-index: 1;

          flex-shrink: 0;

          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;

          padding-top: 18px;
          border-top: 1px solid rgba(130, 160, 135, 0.24);
        }

        .footer-brand {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .footer-logo {
          display: grid;
          place-items: center;

          width: 34px;
          height: 34px;

          border: 1px solid rgba(32, 255, 85, 0.55);

          color: #20ff55;
          font-size: 12px;
          font-weight: 950;
          letter-spacing: -1px;
        }

        .footer-brand > div {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .footer-brand strong {
          color: #e8f0e9;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .footer-brand > div > span {
          color: #718077;
          font-size: 8px;
          letter-spacing: 1px;
        }

        .footer-center {
          color: #718077;
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 1.7px;
        }

        .bottom-bar > a {
          display: inline-flex;
          align-items: center;
          gap: 10px;

          color: #20ff55;
          text-decoration: none;

          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;

          transition: 0.25s ease;
        }

        .bottom-bar > a:hover {
          color: white;
          transform: translateX(3px);
        }

        .bottom-bar > a span {
          font-size: 15px;
        }

        /* ANIMATION */

        @keyframes sponsorFadeIn {
          from {
            opacity: 0;
            transform: translateY(18px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* TABLET */

        @media (max-width: 1000px) {

          .sponsor-page {
            padding-left: 5%;
            padding-right: 5%;
          }

          .main-content {
            gap: 45px;
            grid-template-columns: 1fr 0.95fr;
          }

          .left-content h1 {
            font-size: clamp(55px, 7vw, 76px);
          }

          .right-content {
            padding-left: 28px;
          }

          .section-heading h2 {
            font-size: clamp(34px, 4vw, 45px);
          }

          .package-list {
            gap: 7px;
          }

          .package-item {
            padding: 9px 10px;
          }
        }

        /* MOBILE */

        @media (max-width: 700px) {

          .sponsor-page {
            min-height: calc(100svh - 70px);
            padding: 35px 6% 17px;
            overflow: hidden;
          }

          .main-content {
            grid-template-columns: 1fr;
            gap: 40px;
            padding: 15px 0 35px;
          }

          .left-content {
            max-width: 100%;
          }

          .eyebrow {
            font-size: 9px;
            letter-spacing: 1.8px;
          }

          .hero-heading {
            margin-top: 24px;
          }

          .left-content h1 {
            font-size: clamp(48px, 12vw, 76px);
            letter-spacing: -0.07em;
          }

          .description {
            max-width: 100%;
            font-size: 13px;
            line-height: 1.85;
            margin: 23px 0;
          }

          .hero-caption {
            margin-top: 25px;
            font-size: 8px;
            letter-spacing: 1.2px;
          }

          .right-content {
            padding-left: 0;
            border-left: none;
          }

          .section-heading h2 {
            font-size: clamp(36px, 9vw, 48px);
            margin: 18px 0 12px;
          }

          .section-description {
            font-size: 12px;
            margin-bottom: 20px;
          }

          .benefit {
            padding: 15px 0;
          }

          .benefit h3 {
            font-size: 12px;
          }

          .package-info {
            margin-top: 24px;
          }

          .sponsor-heading {
            align-items: flex-start;
          }

          .sponsor-heading-right {
            display: none;
          }

          .sponsor-heading h2 {
            font-size: 11px;
          }

          .sponsor-item {
            padding: 11px 20px;
          }

          .sponsor-name {
            font-size: 13px;
          }

          .bottom-bar {
            flex-wrap: wrap;
            padding-top: 15px;
          }

          .footer-center {
            display: none;
          }

          .background-watermark {
            top: 35%;
            left: 5%;
            font-size: 230px;
          }
        }

        /* SMALL MOBILE */

        @media (max-width: 400px) {

          .sponsor-page {
            padding-left: 5%;
            padding-right: 5%;
          }

          .left-content h1 {
            font-size: 46px;
          }

          .contact-button {
            min-width: 200px;
            padding: 14px 16px;
          }

          .package-list {
            gap: 6px;
          }

          .package-item {
            padding: 9px;
            gap: 7px;
          }

          .package-item strong {
            font-size: 9px;
          }

          .footer-brand strong {
            font-size: 9px;
          }

          .bottom-bar > a {
            font-size: 8px;
          }
        }

        /* SHORT DESKTOP SCREENS */

        @media (max-height: 750px) and (min-width: 701px) {

          .sponsor-page {
            padding-top: 25px;
          }

          .main-content {
            padding-top: 5px;
            padding-bottom: 25px;
            gap: 55px;
          }

          .hero-heading {
            margin-top: 22px;
          }

          .left-content h1 {
            font-size: clamp(52px, 6vw, 76px);
          }

          .description {
            margin: 20px 0;
          }

          .hero-caption {
            margin-top: 22px;
          }

          .section-heading h2 {
            margin-top: 15px;
            font-size: 38px;
          }

          .benefit {
            padding: 11px 0;
          }

          .package-info {
            margin-top: 18px;
          }

          .sponsor-section {
            padding-top: 17px;
          }
        }

        /* ACCESSIBILITY */

        @media (prefers-reduced-motion: reduce) {

          .marquee-track {
            animation: none;
          }

          .sponsor-page *,
          .sponsor-page *::before,
          .sponsor-page *::after {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }

        }

      `}</style>

    </main>
  );
}