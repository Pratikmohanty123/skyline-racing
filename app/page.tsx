"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

type SiteContentRow = {
  content?: Partial<HomeContent> | null;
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

export default function HomePage() {
  const router = useRouter();

  const [supabase] = useState(() => createClient());

  const [content, setContent] =
    useState<HomeContent>(defaultContent);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadContent() {
      try {
        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "home")
          .maybeSingle();

        if (error) {
          console.error(
            "HOMEPAGE CONTENT ERROR:",
            error.message
          );
          return;
        }

        if (mounted && data?.content) {
          const savedContent = data.content as Partial<HomeContent>;

          setContent({
            ...defaultContent,
            ...savedContent,
          });
        }
      } catch (error) {
        console.error("HOMEPAGE LOAD ERROR:", error);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadContent();

    // REAL-TIME UPDATES WHEN ADMIN PUBLISHES

    const channel = supabase
      .channel("homepage-content")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_content",
          filter: "id=eq.home",
        },
        (payload) => {
          if (!mounted) return;

          if (
            payload.eventType === "DELETE"
          ) {
            setContent(defaultContent);
            return;
          }

          const row = payload.new as SiteContentRow;

          if (row?.content) {
            setContent({
              ...defaultContent,
              ...row.content,
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          console.error(
            "HOMEPAGE REALTIME CONNECTION ERROR"
          );
        }
      });

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return (
    <main className="homepage">

      {/* BACKGROUND EFFECT */}

      <div className="background-glow" />

      {/* HERO SECTION */}

      <section className="hero">

        {/* RACING IMAGE */}

        <div className="hero-shape">

          {content.heroImage ? (
            <img
              src={content.heroImage}
              alt="Skyline Racing electric race car"
              className="hero-image"
              loading="eager"
              fetchPriority="high"
            />
          ) : (
            <div className="image-placeholder">
              <span>SR</span>
              <p>ENGINEERED TO PERFORM</p>
            </div>
          )}

          <div className="image-overlay" />

        </div>

        {/* HERO CONTENT */}

        <div className="hero-content">

          <div className="eyebrow">
            <span className="eyebrow-line" />
            {content.eyebrow}
          </div>

          <h1>
            {content.title1}
            <br />
            <span>{content.title2}</span>
          </h1>

          <p className="description">
            {content.description}
          </p>

          {/* BUTTONS */}

          <div className="hero-buttons">

            <button
              type="button"
              className="goal-button"
              onClick={() => router.push("/goals")}
            >
              {content.goalsButton || "See our goals"}
              <span>↗</span>
            </button>

            <button
              type="button"
              className="sponsor-button"
              onClick={() => router.push("/sponsors")}
            >
              {content.sponsorsButton || "Partner with us"}
              <span>↗</span>
            </button>

          </div>

          <div className="hero-bottom-label">
            <span className="status-dot" />
            ENGINEERING THE FUTURE OF MOTORSPORT
          </div>

        </div>

        {/* QUICK FACTS */}

        <aside className="quick-facts">

          <div className="facts-heading">

            <div>
              <span className="facts-eyebrow">
                GET TO KNOW US
              </span>

              <h2>
                Quick facts<span>.</span>
              </h2>
            </div>

            <div className="facts-logo">
              SR
            </div>

          </div>

          <div className="fact">
            <span>Founded</span>
            <strong>{content.founded}</strong>
          </div>

          <div className="fact">
            <span>Affiliation</span>
            <strong>{content.affiliation}</strong>
          </div>

          <div className="fact">
            <span>Category</span>
            <strong>{content.category}</strong>
          </div>

          <div className="fact">
            <span>Focus</span>
            <strong>{content.focus}</strong>
          </div>

          <div className="contact-fact">

            <p>
              Based at KIIT University — reach us any time at
            </p>

            <a href={`mailto:${content.email}`}>
              {content.email}
              <span> ↗</span>
            </a>

          </div>

        </aside>

      </section>

      {/* BOTTOM BRAND STRIP */}

      <section className="brand-strip">

        <div className="strip-item">
          <span>01</span>
          <strong>DESIGN</strong>
        </div>

        <div className="strip-item">
          <span>02</span>
          <strong>ENGINEER</strong>
        </div>

        <div className="strip-item">
          <span>03</span>
          <strong>INNOVATE</strong>
        </div>

        <div className="strip-item">
          <span>04</span>
          <strong>RACE</strong>
        </div>

      </section>

      {/* LOADING INDICATOR */}

      {loading && (
        <div className="loading-indicator">
          <span className="loading-dot" />
          LOADING SKYLINE RACING...
        </div>
      )}

      <style jsx>{`

        .homepage {
          position: relative;
          isolation: isolate;
          min-height: calc(100vh - 76px);
          overflow: hidden;
          background: #050807;
          color: #f5dcd2;
        }

        /* BACKGROUND */

        .background-glow {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;

          background:
            radial-gradient(
              ellipse at 22% 45%,
              rgba(0,255,65,.37),
              transparent 52%
            ),
            radial-gradient(
              ellipse at 80% 75%,
              rgba(0,190,55,.20),
              transparent 45%
            ),
            #050807;
        }

        /* HERO */

        .hero {
          position: relative;
          z-index: 1;
          width: 100%;
          min-height: calc(100vh - 145px);
          padding: 65px 9%;

          display: grid;
          grid-template-columns: 1.15fr .85fr;
          align-items: center;
          gap: 6%;

          overflow: hidden;
          box-sizing: border-box;
        }

        /* IMAGE SHAPE */

        .hero-shape {
          position: absolute;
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
          opacity: .8;
          transform: skewX(16deg) scale(1.2);
        }

        .image-placeholder {
          width: 100%;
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
          color: rgba(255,255,255,.8);
        }

        .image-placeholder p {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 3px;
          color: white;
        }

        .image-overlay {
          position: absolute;
          inset: 0;

          background: linear-gradient(
            90deg,
            rgba(0,0,0,.05),
            rgba(0,0,0,.35)
          );

          pointer-events: none;
        }

        /* HERO CONTENT */

        .hero-content {
          position: relative;
          z-index: 2;
          min-width: 0;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 12px;

          color: #76e58a;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2.5px;

          margin-bottom: 27px;
        }

        .eyebrow-line {
          width: 30px;
          height: 2px;
          background: #20ff55;
          flex-shrink: 0;
        }

        h1 {
          font-size: clamp(55px,6.5vw,100px);
          font-weight: 950;
          font-style: italic;
          letter-spacing: -5px;
          line-height: .98;
          color: #f5dcd2;
          margin-bottom: 27px;
          overflow-wrap: anywhere;
        }

        h1 span {
          color: #20ff55;
        }

        .description {
          color: #c8ccc8;
          font-size: 15px;
          line-height: 1.9;
          max-width: 570px;
          margin-bottom: 30px;
          overflow-wrap: anywhere;
        }

        /* BUTTONS */

        .hero-buttons {
          display: flex;
          gap: 13px;
          flex-wrap: wrap;
        }

        .hero-buttons button {
          display: flex;
          align-items: center;
          gap: 20px;

          padding: 14px 23px;
          border-radius: 7px;

          font-size: 13px;
          font-weight: 800;

          cursor: pointer;
          transition: .3s;
        }

        .goal-button {
          background: #f5dcd2;
          color: #111;
          border: 1px solid #f5dcd2;
        }

        .sponsor-button {
          background: transparent;
          color: #f5dcd2;
          border: 1px solid rgba(245,220,210,.6);
        }

        .hero-buttons button:hover {
          transform: translateY(-3px);
          background: #20ff55;
          color: #050807;
          border-color: #20ff55;
        }

        .hero-buttons button span {
          font-size: 17px;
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

        .status-dot {
          width: 7px;
          height: 7px;
          background: #20ff55;
          border-radius: 50%;
          box-shadow: 0 0 10px #20ff55;
          flex-shrink: 0;
        }

        /* QUICK FACTS */

        .quick-facts {
          position: relative;
          z-index: 3;

          padding: 25px;

          background: rgba(5,8,7,.96);
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 12px;

          box-shadow: 0 25px 70px rgba(0,0,0,.4);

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
          color: #20ff55;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .quick-facts h2 {
          margin-top: 7px;
          font-size: 21px;
          color: #f5dcd2;
          font-style: italic;
        }

        .quick-facts h2 span {
          color: #20ff55;
        }

        .facts-logo {
          color: #20ff55;
          font-size: 29px;
          font-weight: 950;
          font-style: italic;
        }

        .fact {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 15px;

          padding: 14px 5px;

          border-bottom: 1px solid rgba(255,255,255,.1);

          font-size: 13px;
        }

        .fact span {
          color: #e6bfb2;
          font-weight: 700;
          flex-shrink: 0;
        }

        .fact strong {
          color: white;
          text-align: right;
          overflow-wrap: anywhere;
          min-width: 0;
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

        .contact-fact a {
          color: #20ff55;
          font-size: 12px;
          font-weight: 800;
          text-decoration: none;
          overflow-wrap: anywhere;
        }

        .contact-fact a:hover {
          color: #ffffff;
        }

        /* BRAND STRIP */

        .brand-strip {
          position: relative;
          z-index: 4;

          width: 82%;
          margin: 0 auto;
          padding: 20px 0 25px;

          display: grid;
          grid-template-columns: repeat(4,1fr);

          border-top: 1px solid rgba(32,255,85,.2);
          gap: 15px;
        }

        .strip-item {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .strip-item span {
          color: #20ff55;
          font-size: 10px;
          font-weight: 900;
        }

        .strip-item strong {
          color: #b7c1b9;
          font-size: 10px;
          letter-spacing: 1.5px;
        }

        /* LOADING */

        .loading-indicator {
          position: fixed;
          bottom: 15px;
          right: 15px;
          z-index: 100;

          display: flex;
          align-items: center;
          gap: 9px;

          padding: 10px 15px;

          background: #0a100c;
          border: 1px solid rgba(32,255,85,.3);

          color: #20ff55;
          font-size: 10px;
          letter-spacing: 1px;
        }

        .loading-dot {
          width: 7px;
          height: 7px;
          background: #20ff55;
          border-radius: 50%;
          animation: loadingPulse 1s infinite;
        }

        @keyframes loadingPulse {
          0%, 100% {
            opacity: 1;
            box-shadow: 0 0 8px #20ff55;
          }

          50% {
            opacity: .3;
            box-shadow: none;
          }
        }

        /* RESPONSIVE */

        @media(max-width:850px) {

          .hero {
            grid-template-columns: 1fr;
            padding: 55px 7%;
            gap: 40px;
          }

          .hero-shape {
            width: 60%;
            right: -35%;
          }

          h1 {
            font-size: clamp(50px,10vw,80px);
            letter-spacing: -3px;
          }

          .quick-facts {
            max-width: 550px;
          }

        }

        @media(max-width:600px) {

          .hero {
            padding: 40px 6%;
          }

          .hero-shape {
            width: 80%;
            right: -55%;
            opacity: .45;
          }

          .eyebrow {
            font-size: 9px;
            letter-spacing: 1.5px;
          }

          h1 {
            letter-spacing: -2px;
          }

          .hero-bottom-label {
            margin-top: 35px;
            font-size: 8px;
          }

          .brand-strip {
            width: 88%;
            grid-template-columns: repeat(2,1fr);
            row-gap: 20px;
          }

          .fact {
            font-size: 12px;
          }

          .quick-facts {
            padding: 19px;
          }

        }

      `}</style>

    </main>
  );
}