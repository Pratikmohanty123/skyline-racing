"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Goal = {
  id: string;
  title: string;
  description: string;
  tag: string;
};

type GoalsContent = {
  eyebrow: string;
  title1: string;
  title2: string;
  description: string;
  visionLabel: string;
  visionTitle1: string;
  visionTitle2: string;
  visionDescription: string;
  closingLabel: string;
  closingTitle1: string;
  closingTitle2: string;
  goals: Goal[];
};

const defaultContent: GoalsContent = {
  eyebrow: "OUR VISION & OBJECTIVES",
  title1: "Driven By",
  title2: "Purpose.",
  description:
    "Building better machines, developing better engineers and pushing the boundaries of electric motorsport.",

  visionLabel: "OUR VISION",
  visionTitle1: "More Than Just",
  visionTitle2: "Racing.",
  visionDescription:
    "Our ambition goes beyond the racetrack. We aim to create innovative electric vehicles, develop engineering talent and represent Skyline Racing with excellence at every competition.",

  closingLabel: "THE ROAD AHEAD",
  closingTitle1: "Every Challenge.",
  closingTitle2: "One Direction.",

  goals: [
    {
      id: "1",
      title: "Engineering Excellence",
      description:
        "Design and develop high-performance electric race cars through advanced engineering, simulation and precision manufacturing.",
      tag: "ENGINEERING",
    },
    {
      id: "2",
      title: "Competition Performance",
      description:
        "Compete at national and international Formula Student events while continuously improving vehicle performance.",
      tag: "MOTORSPORT",
    },
    {
      id: "3",
      title: "Electric Innovation",
      description:
        "Explore innovative electric vehicle technologies and develop efficient, reliable and sustainable mobility solutions.",
      tag: "TECHNOLOGY",
    },
    {
      id: "4",
      title: "Continuous Learning",
      description:
        "Build practical engineering knowledge, encourage experimentation and prepare students for real-world challenges.",
      tag: "DEVELOPMENT",
    },
  ],
};

export default function GoalsPage() {
  const [supabase] = useState(() => createClient());
  const [content, setContent] = useState<GoalsContent>(defaultContent);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadGoals() {
      try {
        const { data, error } = await supabase
          .from("goals_content")
          .select("content")
          .eq("id", "main")
          .maybeSingle();

        if (!active) return;

        if (!error && data?.content) {
          setContent({
            ...defaultContent,
            ...data.content,
            goals: Array.isArray(data.content.goals)
              ? data.content.goals
              : defaultContent.goals,
          });
        }

        if (error) {
          console.error("Unable to load Goals content:", error.message);
        }
      } catch (error) {
        console.error("Goals page loading error:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadGoals();

    return () => {
      active = false;
    };
  }, [supabase]);

  if (loading) {
    return (
      <main className="goals-loading">
        <div className="loading-mark">SR</div>
        <p>LOADING OUR OBJECTIVES...</p>

        <style jsx>{`
          .goals-loading {
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #050807;
            color: #20ff55;
            gap: 15px;
          }

          .loading-mark {
            font-size: 65px;
            font-weight: 900;
            font-style: italic;
            letter-spacing: -5px;
          }

          p {
            font-size: 10px;
            letter-spacing: 3px;
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="goals-page">
      {/* FIXED BRAND BACKGROUND */}

      <div className="green-background">
        <div className="background-glow" />
        <span className="background-mark">SR</span>
        <span className="background-label">SKYLINE RACING</span>
      </div>

      <div className="goals-container">

        {/* HERO */}

        <header className="page-heading">
          <span className="eyebrow">
            <span className="eyebrow-line" />
            {content.eyebrow}
          </span>

          <h1>
            {content.title1}{" "}
            <span>{content.title2}</span>
          </h1>

          <p>{content.description}</p>

          <div className="heading-bottom-line" />
        </header>

        {/* VISION */}

        <section className="vision-section">
          <div className="vision-content">
            <span className="section-label">
              {content.visionLabel}
            </span>

            <h2>
              {content.visionTitle1}
              <br />
              <span>{content.visionTitle2}</span>
            </h2>

            <p>{content.visionDescription}</p>

            <div className="vision-decoration">
              <span />
              <span />
              <span />
            </div>
          </div>

          <div className="vision-mark">
            <div className="mark-circle">
              <div className="mark-inner-circle" />
              <span>SR</span>
              <div className="circle-line" />
            </div>

            <span className="mark-caption">
              INNOVATE. ENGINEER. COMPETE.
            </span>
          </div>
        </section>

        {/* OBJECTIVES */}

        <section className="objectives-section">
          <div className="section-heading">
            <div>
              <span className="section-label">
                OUR OBJECTIVES
              </span>

              <h2>
                What We Aim <span>For.</span>
              </h2>

              <p>
                Every objective represents another step towards our vision.
              </p>
            </div>

            <span className="objective-count">
              {String(content.goals.length).padStart(2, "0")}
              <small> OBJECTIVES</small>
            </span>
          </div>

          <div className="goals-grid">
            {content.goals.map((goal, index) => (
              <article className="goal-card" key={goal.id}>
                <div className="goal-top">
                  <span className="goal-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="goal-tag">
                    {goal.tag}
                  </span>
                </div>

                <div className="goal-content">
                  <h3>{goal.title}</h3>

                  <p>{goal.description}</p>
                </div>

                <div className="goal-bottom">
                  <span>SKYLINE RACING</span>

                  <span className="goal-arrow">↗</span>
                </div>
              </article>
            ))}
          </div>

          {content.goals.length === 0 && (
            <p className="empty">
              Our objectives will be announced soon.
            </p>
          )}
        </section>

        {/* CLOSING */}

        <section className="closing-section">
          <div className="closing-content">
            <span className="section-label">
              {content.closingLabel}
            </span>

            <h2>
              {content.closingTitle1}
              <br />
              <span>{content.closingTitle2}</span>
            </h2>
          </div>

          <Link href="/cars" className="explore-button">
            EXPLORE OUR CARS
            <span>↗</span>
          </Link>
        </section>

        {/* FOOTER BRANDING */}

        <div className="page-footer">
          <span>SKYLINE RACING</span>
          <span>ENGINEERED TO COMPETE.</span>
        </div>

      </div>

      <style jsx global>{`
        html,
        body {
          min-height: 100%;
          overflow-x: hidden;
        }
      `}</style>

      <style jsx>{`
        /* MAIN PAGE */

        .goals-page {
          position: relative;
          isolation: isolate;
          width: 100%;
          min-height: calc(100vh - 65px);
          color: #f2f7f2;
          background: #050807;
          font-family: Arial, Helvetica, sans-serif;
          overflow: hidden;
        }

        /* BACKGROUND */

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
              rgba(0, 255, 65, 0.07) 17%,
              rgba(0, 255, 65, 0.65) 35%,
              rgba(0, 210, 48, 0.45) 48%,
              rgba(0, 150, 35, 0.2) 62%,
              transparent 82%
            ),
            linear-gradient(
              135deg,
              #050807 0%,
              #07100a 48%,
              #050807 100%
            );
        }

        .background-glow {
          position: absolute;
          width: 500px;
          height: 500px;
          top: 10%;
          left: 15%;
          border-radius: 50%;
          background: rgba(0, 255, 65, 0.07);
          filter: blur(120px);
        }

        .background-mark {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(-12deg);
          color: rgba(32, 255, 85, 0.035);
          font-size: clamp(250px, 48vw, 680px);
          font-weight: 900;
          font-style: italic;
          letter-spacing: -35px;
          white-space: nowrap;
          user-select: none;
        }

        .background-label {
          position: absolute;
          right: 35px;
          bottom: 25px;
          color: rgba(32, 255, 85, 0.45);
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 4px;
          writing-mode: vertical-rl;
        }

        /* CONTAINER */

        .goals-container {
          position: relative;
          z-index: 1;
          width: min(1120px, 90%);
          margin: 0 auto;
          padding: 65px 0 35px;
        }

        /* HERO */

        .page-heading {
          margin-bottom: 45px;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 11px;
          color: #baffc6;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .eyebrow-line {
          width: 27px;
          height: 2px;
          background: #20ff55;
        }

        .page-heading h1 {
          margin: 20px 0 12px;
          font-size: clamp(42px, 5vw, 62px);
          font-weight: 900;
          letter-spacing: -2.5px;
          line-height: 1.1;
        }

        .page-heading h1 span {
          color: #20ff55;
        }

        .page-heading p {
          max-width: 650px;
          color: #d0dcd2;
          font-size: 14px;
          line-height: 1.9;
        }

        .heading-bottom-line {
          width: 75px;
          height: 3px;
          margin-top: 25px;
          background: #20ff55;
        }

        /* VISION */

        .vision-section {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          align-items: center;
          gap: 50px;
          padding: 42px 0 50px;
          border-top: 1px solid rgba(150, 255, 170, 0.2);
          border-bottom: 1px solid rgba(150, 255, 170, 0.2);
        }

        .section-label {
          color: #20ff55;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .vision-content h2 {
          margin: 17px 0;
          font-size: clamp(38px, 5vw, 58px);
          line-height: 1.08;
          font-weight: 900;
          letter-spacing: -2px;
        }

        .vision-content h2 span {
          color: #20ff55;
        }

        .vision-content p {
          max-width: 570px;
          color: #c5d2c8;
          font-size: 13px;
          line-height: 1.9;
        }

        .vision-decoration {
          display: flex;
          gap: 6px;
          margin-top: 25px;
        }

        .vision-decoration span {
          width: 25px;
          height: 3px;
          background: #20ff55;
        }

        .vision-decoration span:nth-child(2) {
          width: 12px;
          opacity: 0.55;
        }

        .vision-decoration span:nth-child(3) {
          width: 6px;
          opacity: 0.25;
        }

        /* SR MARK */

        .vision-mark {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
        }

        .mark-circle {
          width: 200px;
          height: 200px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          border: 1px solid rgba(32, 255, 85, 0.65);
          border-radius: 50%;
          box-shadow:
            0 0 35px rgba(32, 255, 85, 0.12),
            inset 0 0 35px rgba(32, 255, 85, 0.08);
        }

        .mark-inner-circle {
          position: absolute;
          inset: 12px;
          border: 1px dashed rgba(32, 255, 85, 0.25);
          border-radius: 50%;
        }

        .mark-circle > span {
          position: relative;
          z-index: 2;
          color: #20ff55;
          font-size: 68px;
          font-weight: 900;
          font-style: italic;
          letter-spacing: -5px;
        }

        .circle-line {
          position: absolute;
          width: 245px;
          height: 1px;
          background: rgba(32, 255, 85, 0.35);
          transform: rotate(-45deg);
        }

        .mark-caption {
          color: #baffc6;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
          text-align: center;
        }

        /* OBJECTIVES */

        .objectives-section {
          padding-top: 55px;
        }

        .section-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 28px;
        }

        .section-heading h2 {
          margin: 12px 0 10px;
          font-size: 32px;
          font-weight: 900;
          letter-spacing: -1px;
        }

        .section-heading h2 span {
          color: #20ff55;
        }

        .section-heading p {
          color: #aab8ad;
          font-size: 12px;
          line-height: 1.7;
        }

        .objective-count {
          color: #20ff55;
          font-size: 34px;
          font-weight: 900;
          white-space: nowrap;
        }

        .objective-count small {
          display: block;
          color: #aab8ad;
          font-size: 8px;
          letter-spacing: 2px;
          text-align: right;
        }

        /* GOAL CARDS */

        .goals-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
        }

        .goal-card {
          min-height: 245px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 21px 17px;
          background: rgba(5, 12, 8, 0.86);
          border: 1px solid rgba(150, 255, 170, 0.2);
          backdrop-filter: blur(10px);
          transition:
            transform 0.3s ease,
            border-color 0.3s ease,
            box-shadow 0.3s ease,
            background 0.3s ease;
        }

        .goal-card:hover {
          transform: translateY(-6px);
          border-color: #20ff55;
          background: rgba(5, 18, 9, 0.95);
          box-shadow: 0 12px 35px rgba(0, 255, 65, 0.12);
        }

        .goal-top,
        .goal-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .goal-number {
          color: #20ff55;
          font-size: 13px;
          font-weight: 900;
        }

        .goal-tag {
          color: #aab8ad;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
          text-align: right;
        }

        .goal-content h3 {
          margin: 25px 0 12px;
          font-size: 17px;
          line-height: 1.4;
          font-weight: 800;
        }

        .goal-content p {
          margin: 0;
          color: #aab8ad;
          font-size: 11px;
          line-height: 1.85;
        }

        .goal-bottom {
          margin-top: 25px;
          padding-top: 12px;
          border-top: 1px solid rgba(150, 255, 170, 0.15);
        }

        .goal-bottom > span:first-child {
          color: #8e9b91;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .goal-arrow {
          color: #20ff55;
          font-size: 18px;
          transition: transform 0.3s ease;
        }

        .goal-card:hover .goal-arrow {
          transform: translate(3px, -3px);
        }

        .empty {
          color: #aab8ad;
          padding: 30px;
          text-align: center;
        }

        /* CLOSING SECTION */

        .closing-section {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          margin-top: 60px;
          padding: 32px;
          background: rgba(5, 12, 8, 0.78);
          border: 1px solid rgba(150, 255, 170, 0.2);
          backdrop-filter: blur(10px);
        }

        .closing-section h2 {
          margin: 12px 0 0;
          font-size: 31px;
          line-height: 1.3;
          font-weight: 900;
          letter-spacing: -1px;
        }

        .closing-section h2 span {
          color: #20ff55;
        }

        .explore-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 20px;
          padding: 15px 20px;
          background: #20d64b;
          color: #041006;
          text-decoration: none;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
          white-space: nowrap;
          transition: 0.3s ease;
        }

        .explore-button:hover {
          background: #55ff79;
          transform: translateY(-3px);
          box-shadow: 0 8px 25px rgba(32, 255, 85, 0.2);
        }

        .explore-button span {
          font-size: 17px;
        }

        /* FOOTER BRANDING */

        .page-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          margin-top: 30px;
          padding: 18px 0 5px;
          border-top: 1px solid rgba(150, 255, 170, 0.13);
        }

        .page-footer span {
          color: rgba(186, 255, 198, 0.55);
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        /* TABLET */

        @media (max-width: 900px) {
          .goals-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .vision-section {
            gap: 25px;
          }

          .mark-circle {
            width: 175px;
            height: 175px;
          }
        }

        /* MOBILE */

        @media (max-width: 550px) {
          .goals-container {
            width: 88%;
            padding: 45px 0 25px;
          }

          .page-heading {
            margin-bottom: 35px;
          }

          .page-heading h1 {
            font-size: 43px;
          }

          .page-heading p {
            font-size: 12px;
          }

          .vision-section {
            grid-template-columns: 1fr;
            gap: 35px;
            padding: 32px 0 38px;
          }

          .vision-content h2 {
            font-size: 42px;
          }

          .mark-circle {
            width: 155px;
            height: 155px;
          }

          .mark-circle > span {
            font-size: 52px;
          }

          .circle-line {
            width: 190px;
          }

          .objectives-section {
            padding-top: 40px;
          }

          .section-heading {
            align-items: flex-start;
          }

          .section-heading h2 {
            font-size: 27px;
          }

          .objective-count {
            font-size: 25px;
          }

          .goals-grid {
            grid-template-columns: 1fr;
            gap: 13px;
          }

          .goal-card {
            min-height: 220px;
            padding: 20px;
          }

          .goal-content h3 {
            font-size: 18px;
          }

          .goal-content p {
            font-size: 12px;
          }

          .closing-section {
            align-items: flex-start;
            flex-direction: column;
            padding: 23px;
            margin-top: 40px;
          }

          .closing-section h2 {
            font-size: 26px;
          }

          .explore-button {
            width: 100%;
            justify-content: space-between;
          }

          .background-mark {
            font-size: 260px;
            letter-spacing: -15px;
          }

          .background-label {
            right: 10px;
            bottom: 15px;
            font-size: 8px;
          }

          .page-footer span {
            font-size: 7px;
            letter-spacing: 1px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .goal-card,
          .goal-arrow,
          .explore-button {
            transition: none;
          }
        }
      `}</style>
    </main>
  );
}