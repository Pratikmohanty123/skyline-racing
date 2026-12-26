"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  name: string;
  role: string;
  number: string;
  image: string;
  imageZoom: number;
  imageX: number;
  imageY: number;
};

type TeamContent = {
  eyebrow: string;
  title: string;
  description: string;
  members: Member[];
};

const defaults: TeamContent = {
  eyebrow: "THE PEOPLE BEHIND THE MACHINE",
  title: "The Team.",
  description:
    "The students leading Skyline Racing's engineering, strategy and operations.",
  members: [],
};

function getSafeContent(data: any): TeamContent {
  if (!data || typeof data !== "object") {
    return defaults;
  }

  return {
    eyebrow: data.eyebrow || defaults.eyebrow,
    title: data.title || defaults.title,
    description: data.description || defaults.description,

    members: Array.isArray(data.members)
      ? data.members.map((member: any, index: number) => ({
          id: member.id || String(index),
          name: member.name || "Team Member",
          role: member.role || "Team Member",
          number:
            member.number || String(index + 1).padStart(2, "0"),
          image: member.image || "",
          imageZoom: Number(member.imageZoom ?? 1),
          imageX: Number(member.imageX ?? 50),
          imageY: Number(member.imageY ?? 50),
        }))
      : [],
  };
}

export default function TeamPage() {
  const [content, setContent] = useState<TeamContent>(defaults);

  useEffect(() => {
    let isMounted = true;

    async function loadTeamContent() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "team")
          .maybeSingle();

        // Keep the page usable if Supabase is temporarily unavailable or
        // public read access is not configured. The page already has defaults.
        if (error) return;

        if (isMounted && data?.content) {
          setContent(getSafeContent(data.content));
        }
      } catch {
        // Render the default team content without blocking the page.
      }
    }

    loadTeamContent();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="team-page">

      {}

      <div className="team-background">
        <span className="background-label">
          SKYLINE RACING
        </span>
      </div>

      {}

      <div className="team-container">

        {}

        <section className="team-heading">

          <div className="heading-left">
            <div className="team-eyebrow">
              <span className="eyebrow-line" />
              {content.eyebrow}
            </div>

            <h1>
              Built by <span>passion.</span>
            </h1>
          </div>

          <div className="heading-right">
            <p>
              {content.description}
            </p>

            <div className="team-heading-note">
              <span className="green-dot" />
              ENGINEERED THROUGH TEAMWORK
            </div>
          </div>

        </section>

        {}

        {content.members.length > 0 ? (

          <section className="team-section">

            <div className="team-section-top">
              <div>
                <span className="section-label">
                  THE PEOPLE BEHIND THE MACHINE
                </span>

                <h2>
                  Meet the <span>team.</span>
                </h2>
              </div>

              <div className="member-count">
                <strong>
                  {String(content.members.length).padStart(2, "0")}
                </strong>

                <span>TEAM MEMBERS</span>
              </div>
            </div>

            {}

            <div className="team-scroll-wrapper">

              <div className="team-grid">

                {content.members.map((member, index) => (

                  <article
                    className="member-card"
                    key={member.id}
                  >

                    {}

                    <div className="member-photo">

                      {member.image ? (

                        <div className="member-image-depth">
                          <img
                            src={member.image}
                            alt={member.name}
                            draggable={false}
                            style={{
                              transform: `
                                translate(
                                  ${
                                    (50 - member.imageX) *
                                    (member.imageZoom - 1)
                                  }%,
                                  ${
                                    (50 - member.imageY) *
                                    (member.imageZoom - 1)
                                  }%
                                )
                                scale(${member.imageZoom})
                              `,
                            }}
                          />
                        </div>

                      ) : (

                        <div className="photo-placeholder">
                          <span>IMAGE COMING SOON</span>
                        </div>

                      )}

                      <div className="photo-overlay" />

                      <span className="member-number">
                        {member.number}
                      </span>

                      <span className="member-index">
                        MEMBER / {String(index + 1).padStart(2, "0")}
                      </span>

                      <div className="photo-bottom-line" />

                    </div>

                    {}

                    <div className="member-details">

                      <div className="member-role">
                        <span className="role-dot" />
                        {member.role}
                      </div>

                      <h3>
                        {member.name}
                      </h3>

                      <div className="member-bottom">

                        <span className="member-brand">
                          SKYLINE RACING
                        </span>

                        <span className="member-arrow">
                          ↗
                        </span>

                      </div>

                    </div>

                  </article>

                ))}

              </div>

            </div>

            {}

            {content.members.length > 4 && (

              <div className="scroll-information">

                <div className="scroll-left">
                  <span className="scroll-line" />
                  <span>EXPLORE OUR TEAM</span>
                </div>

                <div className="scroll-right">
                  <span>SCROLL TO DISCOVER</span>
                  <span className="scroll-arrow">→</span>
                </div>

              </div>

            )}

          </section>

        ) : (

          <section className="empty-team">

              <div className="empty-line" />

            <h2>TEAM MEMBERS COMING SOON</h2>

            <p>
              Our team information will be available here soon.
            </p>

          </section>

        )}

        {}

        <footer className="team-footer">

          <div className="footer-brand">
            <strong>SR</strong>
            <span>SKYLINE RACING</span>
          </div>

          <p>
            Driven by ambition. Built through teamwork.
          </p>

          <span className="footer-copy">
            PEOPLE. PASSION. PERFORMANCE.
          </span>

        </footer>

      </div>

      {}

      <style>{`

        * {
          box-sizing: border-box;
        }

        html:has(.team-page),
        body:has(.team-page) {
          overflow-x: hidden !important;
          overflow-y: auto !important;
        }

        header:not(.page-heading),
        .site-header,
        .main-header,
        .navbar,
        .navigation-header,
        [data-site-header] {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          width: 100% !important;
          z-index: 10000 !important;
        }

        .team-page {
          position: relative;
          isolation: isolate;
          width: 100%;
          min-height: 100svh;
          padding-top: 75px;
          overflow: clip;
          background: #050807;
          color: #f2f7f3;
          font-family: Arial, Helvetica, sans-serif;
        }

        .team-background {
          position: fixed;
          inset: 0;
          z-index: -1;
          overflow: hidden;
          pointer-events: none;

          background:
            radial-gradient(
              ellipse at 50% 34%,
              rgba(0, 115, 38, 0.16) 0%,
              rgba(0, 70, 25, 0.08) 34%,
              transparent 68%
            ),
            #050807;
        }

        .background-mark {
          position: absolute;
          right: -50px;
          top: 120px;
          font-size: clamp(250px, 42vw, 620px);
          line-height: .8;
          font-weight: 1000;
          letter-spacing: -55px;
          color: rgba(255,255,255,.018);
          user-select: none;
        }

        .background-label {
          position: absolute;
          bottom: 45px;
          right: 45px;
          color: rgba(255,255,255,.10);
          font-size: 10px;
          letter-spacing: 7px;
          font-weight: 800;
        }

        .team-container {
          position: relative;
          z-index: 1;
          width: min(1450px, calc(100% - 90px));
          min-height: calc(100svh - 75px);
          margin: auto;
          padding: 55px 0 25px;
          display: flex;
          flex-direction: column;
        }

        .team-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 40px;
          padding-bottom: 35px;
          border-bottom: 1px solid rgba(255,255,255,.12);
        }

        .heading-left {
          min-width: 0;
        }

        .team-eyebrow {
          display: flex;
          align-items: center;
          gap: 11px;
          margin-bottom: 20px;
          color: #6cff88;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
        }

        .eyebrow-line {
          width: 28px;
          height: 2px;
          flex-shrink: 0;
          background: #20ff55;
        }

        .team-heading h1 {
          margin: 0;
          color: #f2f7f3;
          font-size: clamp(48px, 5.5vw, 76px);
          font-weight: 950;
          line-height: .98;
          letter-spacing: -4px;
        }

        .team-heading h1 span {
          color: #20ff55;
        }

        .heading-right {
          width: 350px;
          flex-shrink: 0;
        }

        .heading-right p {
          max-width: 350px;
          margin: 0;
          color: #a9b8ad;
          font-size: 13px;
          line-height: 1.9;
        }

        .team-heading-note {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 20px;
          color: #d6e2d9;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.7px;
        }

        .green-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #20ff55;
          box-shadow: 0 0 12px rgba(32,255,85,.7);
        }

        .team-section {
          padding-top: 38px;
        }

        .team-section-top {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 25px;
          margin-bottom: 24px;
        }

        .section-label {
          color: #6cff88;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .team-section-top h2 {
          margin: 12px 0 0;
          color: #f2f7f3;
          font-size: clamp(27px, 3vw, 38px);
          font-weight: 950;
          letter-spacing: -1.8px;
        }

        .team-section-top h2 span {
          color: #20ff55;
        }

        .member-count {
          display: flex;
          align-items: center;
          gap: 12px;
          padding-bottom: 5px;
        }

        .member-count strong {
          color: #20ff55;
          font-size: 29px;
          font-weight: 950;
        }

        .member-count span {
          color: #84958a;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .team-scroll-wrapper {
          width: 100%;
          overflow: visible;
        }

        .team-grid {
          width: 100%;
          display: flex;
          align-items: stretch;
          gap: 18px;
          overflow-x: auto;
          overflow-y: hidden;
          padding: 13px 5px 22px;
          scroll-snap-type: x mandatory;
          scroll-behavior: smooth;
          overscroll-behavior-x: contain;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: thin;
          scrollbar-color: #20ff55 rgba(255,255,255,.06);
        }

        .team-grid::-webkit-scrollbar {
          height: 5px;
        }

        .team-grid::-webkit-scrollbar-track {
          background: rgba(255,255,255,.06);
        }

        .team-grid::-webkit-scrollbar-thumb {
          background: #20ff55;
        }

        .member-card {
          position: relative;
          flex: 0 0 calc((100% - 54px) / 4);
          min-width: 0;
          height: clamp(330px, 48vh, 430px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          scroll-snap-align: start;

          border: 1px solid rgba(150,255,170,.15);
          background: rgba(5,12,8,.92);

          transform: translateZ(0);
          transform-style: preserve-3d;
          box-shadow:
            0 15px 35px rgba(0,0,0,.22),
            0 3px 10px rgba(0,0,0,.16);

          transition:
            transform .45s cubic-bezier(.2,.75,.25,1),
            border-color .35s ease,
            box-shadow .45s ease;
        }

        .member-card:hover {
          z-index: 2;
          transform: perspective(1000px) translateY(-10px) scale(1.025) translateZ(12px);
          border-color: rgba(32,255,85,.65);

          box-shadow:
            0 32px 65px rgba(0,0,0,.48),
            0 10px 24px rgba(0,0,0,.24),
            0 0 22px rgba(32,255,85,.07);
        }

        .member-photo {
          position: relative;
          width: 100%;
          flex: 1 1 auto;
          min-height: 0;
          overflow: hidden;

          background:
            radial-gradient(
              circle at 70% 60%,
              #0cae3a,
              transparent 65%
            ),
            linear-gradient(
              135deg,
              #07120a,
              #087b25,
              #0d9d32
            );
        }

        .member-image-depth {
          position: absolute;
          inset: 0;
          overflow: hidden;
          transform: translateZ(0);
          transition: transform .7s cubic-bezier(.2,.75,.25,1);
          will-change: transform;
        }

        .member-card:hover .member-image-depth {
          transform: scale(1.075) translateZ(18px);
        }

        .member-photo img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          object-position: center;
          pointer-events: none;
          user-select: none;
          transform-origin: center center;
        }

        .photo-placeholder {
          position: absolute;
          inset: 0;
          display: grid;
          place-items: center;

          background:
            radial-gradient(
              circle at 70% 55%,
              rgba(32,255,85,.38),
              transparent 60%
            ),
            linear-gradient(
              135deg,
              #07120a,
              #087b25,
              #0d9d32
            );
        }

        .photo-placeholder span {
          padding: 12px;
          color: rgba(190, 255, 205, .58);
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2.4px;
          text-align: center;
        }

        .photo-overlay {
          position: absolute;
          inset: 0;
          pointer-events: none;
          background:
            linear-gradient(
              to top,
              rgba(0,0,0,.75),
              transparent 55%
            );
        }

        .member-number {
          position: absolute;
          top: 13px;
          left: 13px;
          padding: 8px 11px;

          color: #20ff55;
          background: rgba(0,0,0,.78);
          border: 1px solid rgba(32,255,85,.3);

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .member-index {
          position: absolute;
          bottom: 15px;
          left: 15px;
          color: white;
          font-size: 9px;
          letter-spacing: 1.7px;
          font-weight: 900;
        }

        .photo-bottom-line {
          position: absolute;
          bottom: 0;
          left: 0;
          width: 35%;
          height: 3px;
          background: #20ff55;
          box-shadow: 0 0 15px rgba(32,255,85,.7);
        }

        .member-details {
          flex: 0 0 122px;
          min-height: 122px;
          padding: 15px 16px 12px;

          display: flex;
          flex-direction: column;

          background: rgba(5,12,8,.97);
        }

        .member-role {
          display: flex;
          align-items: center;
          gap: 8px;

          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;

          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.2px;
          text-transform: uppercase;
        }

        .role-dot {
          width: 6px;
          height: 6px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #20ff55;
          box-shadow: 0 0 9px rgba(32,255,85,.6);
        }

        .member-details h3 {
          margin: 12px 0 10px;
          overflow-wrap: anywhere;

          color: #f2f7f3;
          font-size: clamp(14px, 1.2vw, 19px);
          font-weight: 900;
          line-height: 1.2;
        }

        .member-bottom {
          margin-top: auto;
          padding-top: 9px;
          border-top: 1px solid rgba(255,255,255,.10);

          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .member-brand {
          color: #829187;
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .member-arrow {
          width: 25px;
          height: 25px;
          display: grid;
          place-items: center;

          color: #20ff55;
          border: 1px solid rgba(32,255,85,.3);

          font-size: 16px;
          font-weight: 800;

          transition:
            color .25s ease,
            background .25s ease;
        }

        .member-card:hover .member-arrow {
          color: #041007;
          background: #20ff55;
        }

        .scroll-information {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          padding-top: 7px;
        }

        .scroll-left,
        .scroll-right {
          display: flex;
          align-items: center;
          gap: 11px;
        }

        .scroll-left span:last-child,
        .scroll-right span:first-child {
          color: #829187;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.6px;
        }

        .scroll-line {
          width: 25px;
          height: 2px;
          background: #20ff55;
        }

        .scroll-arrow {
          color: #20ff55;
          font-size: 20px;
          animation: scrollMove 1.3s infinite ease-in-out;
        }

        @keyframes scrollMove {
          0%, 100% {
            transform: translateX(0);
          }

          50% {
            transform: translateX(7px);
          }
        }

        .empty-team {
          width: 100%;
          padding: 65px 20px;
          margin-top: 30px;
          text-align: center;

          border: 1px dashed rgba(32,255,85,.25);
          background: rgba(5,12,8,.7);
        }

        .empty-logo {
          color: #20ff55;
          font-size: 60px;
          font-weight: 950;
          letter-spacing: -5px;
        }

        .empty-line {
          width: 45px;
          height: 2px;
          margin: 15px auto;
          background: #20ff55;
        }

        .empty-team h2 {
          color: #f2f7f3;
          font-size: 15px;
          letter-spacing: 2px;
        }

        .empty-team p {
          color: #89968d;
          font-size: 12px;
        }

        .team-footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;

          margin-top: auto;
          padding-top: 30px;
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

        .team-footer p {
          margin: 0;
          color: #829187;
          font-size: 10px;
        }

        .footer-copy {
          color: #66756b;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        @media (max-width: 1200px) {

          .team-container {
            width: calc(100% - 60px);
          }

          .team-grid {
            gap: 13px;
          }

          .member-card {
            flex-basis: calc((100% - 39px) / 4);
            height: clamp(315px, 43vh, 390px);
          }

          .member-details {
            flex-basis: 112px;
            min-height: 112px;
            padding: 13px 11px 10px;
          }

          .member-role {
            font-size: 8px;
          }

          .member-brand {
            font-size: 7px;
          }
        }

        @media (max-width: 950px) {

          .team-container {
            width: calc(100% - 48px);
            padding-top: 40px;
          }

          .team-heading {
            align-items: flex-start;
            gap: 25px;
          }

          .team-heading h1 {
            font-size: clamp(40px, 6vw, 60px);
          }

          .heading-right {
            width: 270px;
          }

          .member-card {
            flex-basis: calc((100% - 26px) / 3);
            height: 390px;
          }

          .member-details h3 {
            font-size: 15px;
          }
        }

        @media (max-width: 700px) {

          .team-container {
            width: calc(100% - 36px);
            padding-top: 35px;
          }

          .team-heading {
            flex-direction: column;
            gap: 20px;
            padding-bottom: 25px;
          }

          .team-heading h1 {
            font-size: 49px;
          }

          .heading-right {
            width: 100%;
          }

          .heading-right p {
            max-width: 470px;
            font-size: 12px;
          }

          .team-section {
            padding-top: 30px;
          }

          .member-card {
            flex-basis: calc((100% - 15px) / 2);
            height: 390px;
          }

          .member-details h3 {
            font-size: 16px;
          }

          .team-footer {
            flex-wrap: wrap;
          }
        }

        @media (max-width: 480px) {

          .team-container {
            width: calc(100% - 32px);
            padding-top: 28px;
          }

          .team-eyebrow {
            font-size: 8px;
            letter-spacing: 2px;
          }

          .team-heading h1 {
            font-size: 42px;
            letter-spacing: -2.5px;
          }

          .team-heading-note {
            font-size: 7px;
          }

          .team-section-top {
            align-items: flex-end;
          }

          .team-section-top h2 {
            font-size: 27px;
          }

          .section-label {
            font-size: 7px;
            letter-spacing: 1.5px;
          }

          .member-count {
            gap: 6px;
          }

          .member-count strong {
            font-size: 22px;
          }

          .member-count span {
            font-size: 6px;
          }

          .team-grid {
            gap: 13px;
            padding: 12px 3px 18px;
          }

          .member-card {
            flex: 0 0 min(78vw, 285px);
            height: 390px;
            scroll-snap-align: center;
          }

          .member-details {
            flex-basis: 115px;
            min-height: 115px;
            padding: 13px 14px;
          }

          .member-details h3 {
            font-size: 17px;
          }

          .scroll-information {
            gap: 10px;
          }

          .scroll-left span:last-child,
          .scroll-right span:first-child {
            font-size: 7px;
            letter-spacing: 1px;
          }

          .team-footer {
            align-items: flex-start;
            flex-direction: column;
            gap: 12px;
            padding-top: 22px;
          }

          .background-label {
            right: 18px;
            bottom: 20px;
            font-size: 8px;
          }

        }

        @media (prefers-reduced-motion: reduce) {

          .member-card,
          .member-image-depth,
          .member-arrow,
          .scroll-arrow {
            transition: none !important;
            animation: none !important;
          }

          .team-grid {
            scroll-behavior: auto;
          }

        }

      `}</style>

    </main>
  );
}