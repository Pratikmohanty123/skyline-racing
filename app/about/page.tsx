"use client";

import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="about-page">

      {/* FULL PAGE GREEN BACKGROUND */}

      <div className="green-background">
        <span className="background-mark">SR</span>
        <span className="background-label">SKYLINE RACING</span>
      </div>

      <div className="about-container">

        {/* PAGE HEADING */}

        <div className="page-heading">
          <span className="heading-eyebrow">
            <span />
            OUR STORY
          </span>

          <h1>About us</h1>

          <p>
            Driven by innovation. United by engineering. Built for electric
            motorsport.
          </p>
        </div>

        {/* MAIN ABOUT SECTION */}

        <section className="about-layout">

          <div className="about-main">

            <span className="section-tag">
              <span />
              WHO WE ARE
            </span>

            <h2>
              Engineering
              <br />
              <span>Beyond Limits.</span>
            </h2>

            <p>
              Established in January 2015, Skyline Racing is KIIT University's
              official Formula Student Electric team. We design, develop and
              manufacture electric Formula Student race cars, bringing
              together engineering, creativity and performance.
            </p>

            <p>
              From conceptual design to manufacturing and testing, we
              transform ideas into competitive racing machines through
              teamwork, innovation and determination.
            </p>

            <Link href="/team" className="about-button">
              DISCOVER OUR TEAM <span>↗</span>
            </Link>

          </div>

          {/* HIGHLIGHTS */}

          <div className="about-highlights">

            <div className="highlight-card">
              <span className="number">01</span>

              <div>
                <h3>Innovation</h3>
                <p>Creating smarter engineering solutions.</p>
              </div>

              <span className="arrow">↗</span>
            </div>

            <div className="highlight-card">
              <span className="number">02</span>

              <div>
                <h3>Performance</h3>
                <p>Building electric racing machines.</p>
              </div>

              <span className="arrow">↗</span>
            </div>

            <div className="highlight-card">
              <span className="number">03</span>

              <div>
                <h3>Teamwork</h3>
                <p>One team working towards one vision.</p>
              </div>

              <span className="arrow">↗</span>
            </div>

          </div>

        </section>

        {/* ACHIEVEMENTS */}

        <section className="achievement-strip">

          <div className="achievement">
            <strong>2015</strong>
            <span>ESTABLISHED</span>
          </div>

          <div className="achievement">
            <strong>2019</strong>
            <span>FORMULA GREEN CHAMPIONS</span>
          </div>

          <div className="achievement">
            <strong>2020</strong>
            <span>EFFICYCLE OVERALL WINNER</span>
          </div>

          <div className="achievement">
            <strong>2021</strong>
            <span>FORMULA BHARAT RUNNER-UP</span>
          </div>

        </section>

        {/* BOTTOM BRANDING */}

        <footer className="about-footer">

          <div className="footer-brand">
            <strong>SR</strong>
            <span>SKYLINE RACING</span>
          </div>

          <p>
            Driven by ambition. Built through engineering.
          </p>

          <span className="footer-caption">
            PEOPLE. PASSION. PERFORMANCE.
          </span>

        </footer>

      </div>

      {/* =================================
          STYLES
      ================================= */}

      <style jsx>{`

        /* =================================
           MAIN PAGE
        ================================= */

        .about-page {
          min-height: calc(100vh - 65px);
          width: 100%;
          position: relative;
          isolation: isolate;
          overflow: hidden;
          display: flex;
          align-items: center;
          background: #050807;
          color: #f5f7f5;
          font-family: Arial, Helvetica, sans-serif;
        }

        /* =================================
           CONTACT / TEAM PAGE BACKGROUND
        ================================= */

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

        /* LARGE SR WATERMARK */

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

        /* BACKGROUND BRANDING */

        .background-label {
          position: absolute;
          bottom: 25px;
          right: 40px;

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 5px;

          color: rgba(32, 255, 85, .12);
        }

        /* =================================
           MAIN CONTAINER
        ================================= */

        .about-container {
          position: relative;
          z-index: 1;

          width: min(1120px, 88%);
          margin: 0 auto;
          padding: 65px 0 35px;
        }

        /* =================================
           PAGE HEADING
        ================================= */

        .page-heading {
          margin-bottom: 42px;
        }

        .heading-eyebrow {
          display: flex;
          align-items: center;
          gap: 10px;

          margin-bottom: 13px;

          color: #baffc6;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .heading-eyebrow span {
          width: 25px;
          height: 2px;
          background: #20ff55;
        }

        .page-heading h1 {
          margin: 0 0 10px;

          color: #f5f7f5;
          font-size: clamp(38px, 5vw, 55px);
          font-weight: 900;
          letter-spacing: -2px;
        }

        .page-heading p {
          margin: 0;

          color: #b2c0b5;
          font-size: 14px;
          line-height: 1.7;
        }

        /* =================================
           ABOUT LAYOUT
        ================================= */

        .about-layout {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          align-items: center;
          gap: 65px;
        }

        /* =================================
           SECTION TAG
        ================================= */

        .section-tag {
          display: flex;
          align-items: center;
          gap: 10px;

          color: #baffc6;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .section-tag span {
          width: 25px;
          height: 2px;
          background: #20ff55;
        }

        /* =================================
           ABOUT TEXT
        ================================= */

        .about-main h2 {
          margin: 22px 0;

          color: #f5f7f5;
          font-size: clamp(43px, 5.5vw, 68px);
          line-height: 1.05;
          letter-spacing: -3px;
          font-weight: 900;
        }

        .about-main h2 span {
          color: #20ff55;
        }

        .about-main p {
          max-width: 570px;
          color: #e0e9e1;
          font-size: 13px;
          line-height: 1.9;
          margin-bottom: 14px;
        }

        /* =================================
           ABOUT BUTTON
        ================================= */

        .about-button {
          display: inline-flex;
          align-items: center;
          gap: 25px;

          margin-top: 18px;
          padding: 15px 21px;

          background: #20d64b;
          color: #041006;

          text-decoration: none;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.3px;

          transition:
            background .3s ease,
            transform .3s ease,
            box-shadow .3s ease;
        }

        .about-button:hover {
          background: #55ff79;
          transform: translateY(-3px);

          box-shadow:
            0 8px 25px rgba(32, 255, 85, 0.3);
        }

        .about-button span {
          font-size: 17px;
        }

        /* =================================
           HIGHLIGHTS
        ================================= */

        .about-highlights {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .highlight-card {
          display: grid;
          grid-template-columns: 35px 1fr 20px;
          align-items: center;
          gap: 15px;

          padding: 22px;

          background: rgba(5, 12, 8, 0.82);
          border: 1px solid rgba(150, 255, 170, 0.2);

          backdrop-filter: blur(12px);

          transition:
            border-color .3s ease,
            transform .3s ease,
            background .3s ease;
        }

        .highlight-card:hover {
          border-color: #20ff55;
          transform: translateX(5px);
          background: rgba(5, 18, 9, 0.95);
        }

        .number {
          color: #20ff55;
          font-size: 11px;
          font-weight: 900;
        }

        .highlight-card h3 {
          margin: 0 0 6px;
          color: #f5f7f5;
          font-size: 18px;
        }

        .highlight-card p {
          margin: 0;
          color: #aab8ad;
          font-size: 11px;
        }

        .arrow {
          color: #20ff55;
          font-size: 17px;
        }

        /* =================================
           ACHIEVEMENTS
        ================================= */

        .achievement-strip {
          display: grid;
          grid-template-columns: repeat(4, 1fr);

          margin-top: 65px;

          background: rgba(5, 12, 8, 0.78);
          border: 1px solid rgba(150, 255, 170, 0.2);

          backdrop-filter: blur(10px);
        }

        .achievement {
          display: flex;
          flex-direction: column;
          gap: 8px;

          padding: 21px 17px;

          border-right: 1px solid rgba(150, 255, 170, 0.16);
        }

        .achievement:last-child {
          border-right: none;
        }

        .achievement strong {
          color: #20ff55;
          font-size: 25px;
          font-weight: 900;
        }

        .achievement span {
          color: #c1cec4;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        /* =================================
           FOOTER
        ================================= */

        .about-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;

          margin-top: 35px;
          padding-top: 20px;

          border-top: 1px solid rgba(255,255,255,.10);
        }

        .footer-brand {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .footer-brand strong {
          color: #20ff55;
          font-size: 25px;
          font-weight: 950;
          letter-spacing: -2px;
        }

        .footer-brand span {
          color: #a9b8ad;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .about-footer p {
          margin: 0;
          color: #829187;
          font-size: 10px;
        }

        .footer-caption {
          color: #66756b;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        /* =================================
           TABLET
        ================================= */

        @media (max-width: 800px) {

          .about-layout {
            grid-template-columns: 1fr;
            gap: 40px;
          }

          .achievement-strip {
            grid-template-columns: repeat(2, 1fr);
          }

          .achievement:nth-child(2) {
            border-right: none;
          }

          .achievement:nth-child(-n + 2) {
            border-bottom: 1px solid rgba(150, 255, 170, 0.16);
          }

          .about-footer {
            flex-wrap: wrap;
          }

        }

        /* =================================
           MOBILE
        ================================= */

        @media (max-width: 500px) {

          .about-container {
            width: 90%;
            padding: 45px 0;
          }

          .page-heading {
            margin-bottom: 35px;
          }

          .page-heading p {
            font-size: 12px;
          }

          .about-main h2 {
            font-size: 45px;
            letter-spacing: -2px;
          }

          .about-main p {
            font-size: 12px;
          }

          .highlight-card {
            padding: 18px;
          }

          .achievement {
            padding: 17px 12px;
          }

          .achievement strong {
            font-size: 22px;
          }

          .achievement span {
            font-size: 8px;
          }

          .background-mark {
            right: -40px;
            font-size: 330px;
          }

          .background-label {
            right: 18px;
            bottom: 18px;
            font-size: 8px;
          }

          .about-footer {
            align-items: flex-start;
            flex-direction: column;
            gap: 12px;
          }

        }

        /* =================================
           REDUCED MOTION
        ================================= */

        @media (prefers-reduced-motion: reduce) {

          .highlight-card,
          .about-button {
            transition: none;
          }

        }

      `}</style>

    </main>
  );
}