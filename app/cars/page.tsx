
"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import type { CSSProperties } from "react";
import { createClient } from "@/lib/supabase/client";

type Car = {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
  galleryImages?: string[];

  imageZoom?: number;
  imageX?: number;
  imageY?: number;

  features: [string, string][];
  specifications: [string, string][];
};

type CarsContent = {
  eyebrow: string;
  title: string;
  description: string;
  cars: Car[];
};

const DEFAULT_CONTENT: CarsContent = {
  eyebrow: "ENGINEERING · INNOVATION · PERFORMANCE",

  title: "Our Cars",

  description:
    "Electric Formula Student race cars, designed, built and tested in-house.",

  cars: [
    {
      id: "sr27",
      name: "SR-27",
      subtitle: "Next-gen car, in development",

      description:
        "Our next-generation electric Formula Student vehicle, built with a focus on enhanced performance, innovative engineering, lightweight design and improved reliability.",

      image: "/images/sr-27.jpg",

      imageZoom: 1,
      imageX: 50,
      imageY: 50,

      features: [
        ["Electric", "Powertrain"],
        ["Lightweight", "Chassis focus"],
        ["In development", "Current status"],
        ["KIIT University", "Built by"],
      ],

      specifications: [
        ["Vehicle", "SR-27"],
        ["Powertrain", "Electric"],
        ["Category", "Formula Student"],
        ["Development", "In progress"],
        ["Engineering", "In-house"],
        ["Focus", "Performance and reliability"],
      ],
    },

    {
      id: "competition",

      name: "Competition Car",

      subtitle: "Fielded at national Formula Student events",

      description:
        "Our competition vehicle represents our engineering capabilities, combining vehicle dynamics, design, manufacturing and testing for Formula Student events.",

      image: "/images/competition-car.jpg",

      imageZoom: 1,
      imageX: 50,
      imageY: 50,

      features: [
        ["Electric", "Powertrain"],
        ["In-house", "Manufacturing"],
        ["Formula Student", "Class"],
        ["India", "Competition"],
      ],

      specifications: [
        ["Vehicle", "Competition car"],
        ["Powertrain", "Electric"],
        ["Category", "Formula Student"],
        ["Manufacturing", "In-house"],
        ["Competition", "National events"],
        ["Team", "Skyline Racing"],
      ],
    },
  ],
};

function getCarImageStyle(car: Car): CSSProperties {
  const zoom = Math.max(
    1,
    Math.min(4, Number(car.imageZoom ?? 1))
  );

  const x = Number(car.imageX ?? 50);
  const y = Number(car.imageY ?? 50);

  return {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "50% 50%",

    transform: `
      translate(
        ${(50 - x) * (zoom - 1)}%,
        ${(50 - y) * (zoom - 1)}%
      )
      scale(${zoom})
    `,

    transformOrigin: "center center",
  };
}

function normalizeCar(car: Car): Car {
  return {
    ...car,

    image: String(car.image ?? ""),
    galleryImages: Array.isArray(car.galleryImages)
      ? car.galleryImages.filter(
          (url): url is string => typeof url === "string" && url.trim().length > 0
        ).slice(0, 5)
      : car.image
        ? [car.image]
        : [],

    imageZoom: Number(car.imageZoom ?? 1),
    imageX: Number(car.imageX ?? 50),
    imageY: Number(car.imageY ?? 50),

    features: Array.isArray(car.features)
      ? car.features
      : [],

    specifications: Array.isArray(car.specifications)
      ? car.specifications
      : [],
  };
}

function normalizeContent(
  saved: Partial<CarsContent>
): CarsContent {
  return {
    ...DEFAULT_CONTENT,
    ...saved,

    cars:
      Array.isArray(saved.cars)
        ? saved.cars.map(normalizeCar)
        : DEFAULT_CONTENT.cars,
  };
}

export default function CarsPage() {
  const supabase = useMemo(
    () => createClient(),
    []
  );

  const [content, setContent] =
    useState<CarsContent>(DEFAULT_CONTENT);

  const [selectedCar, setSelectedCar] =
    useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const activeCar = content.cars.find(
    (car) => car.id === selectedCar
  );

  const activeImages = activeCar
    ? Array.from(
        new Set([
          ...(activeCar.image ? [activeCar.image] : []),
          ...(Array.isArray(activeCar.galleryImages)
            ? activeCar.galleryImages
            : []),
        ])
      ).slice(0, 5)
    : [];


  useEffect(() => {
    setActiveImageIndex(0);
  }, [selectedCar]);

  useEffect(() => {
    let mounted = true;

    async function loadCars() {
      try {
        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "cars")
          .maybeSingle();

        if (!mounted) return;

        if (error) {
          console.error(
            "Cars content loading error:",
            error.message
          );
        } else if (data?.content) {
          setContent(
            normalizeContent(
              data.content as Partial<CarsContent>
            )
          );
        }
      } catch (error) {
        console.error(
          "Cars loading error:",
          error
        );
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadCars();

    const channel = supabase
      .channel("public-cars-content")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "site_content",
          filter: "id=eq.cars",
        },
        (payload) => {
          const saved = (
            payload.new as {
              content?: Partial<CarsContent>;
            }
          )?.content;

          if (saved && mounted) {
            setContent(normalizeContent(saved));
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      void supabase.removeChannel(channel);
    };
  }, [supabase]);


  if (loading) {
    return (
      <main className="cars-loading">
        <div className="loading-background">
          <span className="loading-watermark">
            SR
          </span>
        </div>

        <div className="loading-content">
          <div className="loading-logo">
            SR
          </div>

          <div className="loading-spinner" />

          <p>LOADING SKYLINE VEHICLES</p>
        </div>

        <style jsx>{`
          .cars-loading {
            min-height: 100vh;
            position: relative;
            isolation: isolate;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            background: #050807;
            color: #20ff55;
            font-family: Arial, sans-serif;
          }

          .loading-background {
            position: absolute;
            inset: 0;
            z-index: -1;
            background:
              linear-gradient(
                135deg,
                transparent 5%,
                rgba(0,255,65,.65) 35%,
                rgba(0,150,35,.2) 62%,
                transparent 82%
              ),
              linear-gradient(
                135deg,
                #050807,
                #07100a 48%,
                #050807
              );
          }

          .loading-watermark {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: rgba(32,255,85,.035);
            font-size: 400px;
            font-weight: 900;
            font-style: italic;
          }

          .loading-content {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 22px;
          }

          .loading-logo {
            font-size: 65px;
            font-weight: 900;
            font-style: italic;
            letter-spacing: -5px;
          }

          .loading-spinner {
            width: 36px;
            height: 36px;
            border: 2px solid rgba(255,255,255,.12);
            border-top-color: #20ff55;
            border-radius: 50%;
            animation: spin .8s linear infinite;
          }

          p {
            font-size: 9px;
            font-weight: 800;
            letter-spacing: 3px;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .loading-spinner {
              animation: none;
            }
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="cars-page">

      <div className="cars-background-art">
        <div className="background-glow" />

        <span className="background-watermark">
          SR
        </span>

        <span className="background-brand">
          SKYLINE RACING
        </span>
      </div>

      <div className="cars-container">

        {!activeCar ? (
          <>

            <header className="page-heading">

              <span className="eyebrow">
                <span className="eyebrow-line" />
                {content.eyebrow}
              </span>

              <h1>
                {content.title}
                <span>.</span>
              </h1>

              <p>{content.description}</p>

              <div className="heading-bottom">
                <span />
                <span />
                <span />
              </div>

            </header>

            <section className="collection-section">

              <div className="collection-heading">

                <div>
                  <span className="section-label">
                    THE FLEET
                  </span>

                  <h2>
                    Built to <span>Perform.</span>
                  </h2>
                </div>

                <div className="vehicle-count">
                  <strong>
                    {String(content.cars.length).padStart(2, "0")}
                  </strong>

                  <span>VEHICLES</span>
                </div>

              </div>

              {content.cars.length > 0 ? (
                <div className="car-gallery">

                  {content.cars.map((car, index) => (

                    <button
                      type="button"
                      className="car-card"
                      key={car.id}
                      onClick={() => setSelectedCar(car.id)}
                      aria-label={`View ${car.name} details`}
                    >

                      <div className="car-image">

                        {car.image ? (
                          <img
                            src={car.image}
                            alt={car.name}
                            style={getCarImageStyle(car)}
                            loading={index > 1 ? "lazy" : "eager"}
                          />
                        ) : (
                          <div className="empty-photo">
                            <span>SR</span>
                            <p>IMAGE COMING SOON</p>
                          </div>
                        )}

                        <div className="image-overlay" />

                        <span className="image-index">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="explore-label">
                          EXPLORE VEHICLE
                          <span>↗</span>
                        </span>

                      </div>

                      <div className="car-info">

                        <div className="car-title-row">

                          <div>
                            <span className="car-category">
                              SKYLINE RACING
                            </span>

                            <h3>{car.name}</h3>
                          </div>

                          <span className="card-arrow">
                            ↗
                          </span>

                        </div>

                        <p className="car-subtitle">
                          {car.subtitle}
                        </p>

                        <div className="card-divider" />

                        <div className="features">

                          {car.features.slice(0, 4).map(
                            ([title, subtitle], featureIndex) => (

                              <div
                                className="feature"
                                key={`${car.id}-feature-${featureIndex}`}
                              >
                                <strong>{title}</strong>

                                <span>{subtitle}</span>
                              </div>

                            )
                          )}

                        </div>

                      </div>

                    </button>

                  ))}

                </div>
              ) : (
                <div className="empty-collection">
                  <span>SR</span>
                  <h3>Our vehicles are coming soon.</h3>
                  <p>Stay tuned for updates from Skyline Racing.</p>
                </div>
              )}

              {content.cars.length > 1 && (
                <div className="gallery-hint">
                  <span className="hint-line" />
                  DRAG OR SCROLL TO EXPLORE MORE VEHICLES
                  <span>→</span>
                </div>
              )}

            </section>

            <section className="cars-closing">

              <div>
                <span className="section-label">
                  ENGINEERING OUR FUTURE
                </span>

                <h2>
                  Driven by <span>Innovation.</span>
                </h2>

                <p>
                  Every vehicle represents our commitment
                  to engineering, teamwork and performance.
                </p>
              </div>

              <div className="closing-mark">
                SR
              </div>

            </section>

          </>
        ) : (

          <section className="car-detail">

            <div className="detail-navigation">

              <button
                type="button"
                className="back-button"
                onClick={() => setSelectedCar(null)}
              >
                <span>←</span>
                BACK TO COLLECTION
              </button>

              <div className="car-tabs">

                {content.cars.map((car) => (

                  <button
                    type="button"
                    key={car.id}
                    className={
                      selectedCar === car.id
                        ? "selected"
                        : ""
                    }
                    onClick={() => setSelectedCar(car.id)}
                  >
                    {car.name}
                  </button>

                ))}

              </div>

            </div>

            <div className="detail-image">

              {activeImages.length > 0 ? (
                <div
                  className="detail-image-track"
                  style={{
                    transform: `translate3d(-${activeImageIndex * 100}%, 0, 0)`,
                  }}
                >
                  {activeImages.map((image, index) => (
                    <div className="detail-image-slide" key={`${image}-${index}`}>
                      <img
                        src={image}
                        alt={`${activeCar.name} photo ${index + 1}`}
                        style={
                          index === 0
                            ? getCarImageStyle(activeCar)
                            : {
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                                objectPosition: "center",
                              }
                        }
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-photo">
                  <span>SR</span>
                  <p>IMAGE COMING SOON</p>
                </div>
              )}

              {activeImages.length > 1 && (
                <>
                  <button
                    type="button"
                    className="slider-arrow slider-arrow-left"
                    onClick={() =>
                      setActiveImageIndex((current) =>
                        current === 0 ? activeImages.length - 1 : current - 1
                      )
                    }
                    aria-label="Previous car photo"
                  >
                    ‹
                  </button>

                  <button
                    type="button"
                    className="slider-arrow slider-arrow-right"
                    onClick={() =>
                      setActiveImageIndex((current) =>
                        current === activeImages.length - 1 ? 0 : current + 1
                      )
                    }
                    aria-label="Next car photo"
                  >
                    ›
                  </button>

                  <div className="slider-pagination" aria-label="Choose car photo">
                    {activeImages.map((image, index) => (
                      <button
                        type="button"
                        key={`${image}-dot-${index}`}
                        className={index === activeImageIndex ? "active" : ""}
                        onClick={() => setActiveImageIndex(index)}
                        aria-label={`Show photo ${index + 1}`}
                        aria-current={index === activeImageIndex ? "true" : undefined}
                      />
                    ))}
                  </div>

                  <span className="slider-counter">
                    {String(activeImageIndex + 1).padStart(2, "0")} / {String(activeImages.length).padStart(2, "0")}
                  </span>
                </>
              )}

              <div className="detail-image-overlay" />

              <span className="detail-image-label">
                SKYLINE RACING
              </span>

              <span className="detail-image-number">
                {activeCar.name}
              </span>

            </div>

            <div className="detail-heading">

              <div>
                <span className="section-label">
                  SKYLINE RACING VEHICLE
                </span>

                <h1>{activeCar.name}<span>.</span></h1>

                <p>{activeCar.subtitle}</p>
              </div>

              <div className="detail-number">
                SR
              </div>

            </div>

            <div className="detail-description">
              <span className="section-label">
                ABOUT THE VEHICLE
              </span>

              <p>{activeCar.description}</p>
            </div>

            <section className="detail-features">

              <div className="detail-section-heading">
                <span className="section-label">
                  VEHICLE HIGHLIGHTS
                </span>

                <h2>
                  Key <span>Features.</span>
                </h2>
              </div>

              <div className="specification-grid">

                {activeCar.features.map(
                  ([title, subtitle], index) => (

                    <div
                      className="spec-card"
                      key={`${activeCar.id}-spec-${index}`}
                    >
                      <span className="spec-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <strong>{title}</strong>

                      <span className="spec-caption">
                        {subtitle}
                      </span>
                    </div>

                  )
                )}

              </div>

            </section>

            <section className="technical-section">

              <div className="detail-section-heading">
                <span className="section-label">
                  ENGINEERING DATA
                </span>

                <h2>
                  Technical <span>Overview.</span>
                </h2>

                <p>
                  An overview of the vehicle's engineering
                  and development details.
                </p>
              </div>

              <div className="technical-grid">

                {activeCar.specifications.map(
                  ([label, value], index) => (

                    <div
                      className="technical-item"
                      key={`${activeCar.id}-technical-${index}`}
                    >
                      <span className="technical-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="technical-label">
                        {label}
                      </span>

                      <strong>{value}</strong>
                    </div>

                  )
                )}

              </div>

            </section>

            <button
              type="button"
              className="back-button bottom-back"
              onClick={() => setSelectedCar(null)}
            >
              <span>←</span>
              BACK TO ALL VEHICLES
            </button>

          </section>
        )}

        <footer className="cars-footer">
          <span>SKYLINE RACING</span>
          <span>ENGINEERED TO COMPETE.</span>
        </footer>

      </div>

      <style jsx>{`

        * {
          box-sizing: border-box;
        }

        :global(header:not(.page-heading)),
        :global(.site-header),
        :global(.main-header),
        :global(.navbar),
        :global(.navigation-header),
        :global([data-site-header]) {
          position: fixed !important;
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          width: 100% !important;
          z-index: 10000 !important;
        }

        :global(html),
        :global(body) {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden !important;
          scroll-behavior: smooth;
        }

        .cars-page {
          --accent: #20ff55;
          --accent-dark: #16cf43;
          --text: #f2f7f2;
          --muted: #aab8ad;
          --surface: rgba(5, 12, 8, .88);
          --border: rgba(150, 255, 170, .18);

          width: 100%;
          min-height: 100vh;
          position: relative;
          isolation: isolate;
          
          padding-top: 90px;
          overflow-x: clip;
          overflow-y: visible;

          background: #050807;
          color: var(--text);

          font-family:
            Arial,
            Helvetica,
            sans-serif;
        }

        .cars-background-art {
          position: fixed;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          overflow: hidden;

          background:
            linear-gradient(
              135deg,
              transparent 5%,
              rgba(0,255,65,.07) 17%,
              rgba(0,255,65,.65) 35%,
              rgba(0,210,48,.45) 48%,
              rgba(0,150,35,.2) 62%,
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
          width: 550px;
          height: 550px;
          top: 10%;
          left: 15%;
          border-radius: 50%;
          background: rgba(0,255,65,.07);
          filter: blur(130px);
        }

        .background-watermark {
          position: absolute;
          top: 50%;
          left: 50%;

          transform:
            translate(-50%, -50%)
            rotate(-12deg);

          color: rgba(32,255,85,.035);

          font-size: clamp(260px, 48vw, 680px);
          font-weight: 900;
          font-style: italic;
          letter-spacing: -35px;
          white-space: nowrap;
          user-select: none;
        }

        .background-brand {
          position: absolute;
          right: 35px;
          bottom: 25px;

          color: rgba(32,255,85,.45);

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 4px;

          writing-mode: vertical-rl;
        }

        .cars-container {
          position: relative;
          z-index: 1;

          width: min(1180px, 90%);
          margin: 0 auto;

          padding:
            clamp(45px, 6vw, 70px)
            0
            35px;
        }

        .page-heading {
          max-width: 760px;
          margin-bottom: 55px;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 12px;

          color: #baffc6;

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .eyebrow-line {
          width: 27px;
          height: 2px;
          background: var(--accent);
        }

        .page-heading h1 {
          margin: 20px 0 14px;

          color: #f5f7f5;

          font-size: clamp(46px, 6vw, 72px);
          line-height: 1.05;
          font-weight: 900;
          letter-spacing: -3px;
        }

        .page-heading h1 span {
          color: var(--accent);
        }

        .page-heading > p:last-of-type {
          max-width: 620px;

          color: #c2cec5;

          font-size: 14px;
          line-height: 1.9;
        }

        .heading-bottom {
          display: flex;
          gap: 6px;
          margin-top: 27px;
        }

        .heading-bottom span {
          width: 35px;
          height: 3px;
          background: var(--accent);
        }

        .heading-bottom span:nth-child(2) {
          width: 17px;
          opacity: .55;
        }

        .heading-bottom span:nth-child(3) {
          width: 8px;
          opacity: .25;
        }

        .collection-section {
          width: 100%;
        }

        .collection-heading {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;

          margin-bottom: 25px;
        }

        .section-label {
          display: block;

          color: var(--accent);

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .collection-heading h2 {
          margin: 12px 0 0;

          color: #f5f7f5;

          font-size: 32px;
          font-weight: 900;
          letter-spacing: -1px;
        }

        .collection-heading h2 span {
          color: var(--accent);
        }

        .vehicle-count {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
        }

        .vehicle-count strong {
          color: var(--accent);
          font-size: 35px;
          font-weight: 900;
        }

        .vehicle-count span {
          color: #aab8ad;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .car-gallery {
          display: flex;
          align-items: stretch;
          gap: 20px;

          width: 100%;

          overflow-x: auto;
          overflow-y: hidden;

          padding: 8px 3px 22px;

          scroll-snap-type: x mandatory;
          scroll-behavior: smooth;
          overscroll-behavior-x: contain;
          overscroll-behavior-y: none;
          touch-action: pan-x pan-y;

          -webkit-overflow-scrolling: touch;

          scrollbar-width: thin;
          scrollbar-color: var(--accent) #142019;
        }

        .car-gallery::-webkit-scrollbar {
          height: 7px;
        }

        .car-gallery::-webkit-scrollbar-track {
          background: #142019;
          border-radius: 20px;
        }

        .car-gallery::-webkit-scrollbar-thumb {
          background: var(--accent);
          border-radius: 20px;
        }

        .car-card {
          flex: 0 0 350px;
          width: 350px;
          min-width: 0;

          display: flex;
          flex-direction: column;

          padding: 0;
          text-align: left;

          background: var(--surface);

          color: var(--text);

          border: 1px solid var(--border);
          border-radius: 4px;

          overflow: hidden;

          cursor: pointer;

          scroll-snap-align: start;

          transition:
            transform .3s ease,
            border-color .3s ease,
            box-shadow .3s ease,
            background .3s ease;
        }

        .car-card:hover {
          transform: translateY(-7px);

          border-color: var(--accent);

          background: rgba(5, 16, 8, .97);

          box-shadow:
            0 18px 45px rgba(0,0,0,.35),
            0 0 20px rgba(32,255,85,.07);
        }

        .car-card:focus-visible {
          outline: 2px solid var(--accent);
          outline-offset: 4px;
        }

        .car-image {
          position: relative;

          width: 100%;
          aspect-ratio: 16 / 10;

          background: #101714;

          overflow: hidden;
        }

        .car-image img {
          display: block;

          width: 100%;
          height: 100%;
          max-width: none;

          object-fit: cover;

          border: 0;
          margin: 0;
          padding: 0;

          transition: filter .35s ease;
        }

        .car-card:hover .car-image img {
          filter: brightness(1.1);
        }

        .image-overlay {
          position: absolute;
          inset: 0;

          background:
            linear-gradient(
              180deg,
              rgba(0,0,0,.3),
              transparent 35%,
              transparent 60%,
              rgba(0,0,0,.75)
            );

          pointer-events: none;
        }

        .image-index {
          position: absolute;
          top: 15px;
          left: 15px;

          color: white;

          font-size: 11px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .explore-label {
          position: absolute;
          right: 14px;
          bottom: 14px;

          display: flex;
          align-items: center;
          gap: 15px;

          padding: 10px 13px;

          background: var(--accent);
          color: #041006;

          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;

          opacity: 0;
          transform: translateY(7px);

          transition: .3s ease;
        }

        .explore-label span {
          font-size: 15px;
        }

        .car-card:hover .explore-label,
        .car-card:focus-visible .explore-label {
          opacity: 1;
          transform: translateY(0);
        }

        .empty-photo {
          width: 100%;
          height: 100%;

          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;

          background: #101b13;
          color: var(--accent);
        }

        .empty-photo span {
          font-size: 55px;
          font-weight: 900;
          font-style: italic;
        }

        .empty-photo p {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .car-info {
          display: flex;
          flex-direction: column;
          flex: 1;

          padding: 23px 21px;
        }

        .car-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .car-category {
          color: var(--accent);

          font-size: 8px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .car-info h3 {
          margin: 8px 0 0;

          color: #f5f7f5;

          font-size: 23px;
          font-weight: 900;
          letter-spacing: -.5px;
        }

        .card-arrow {
          width: 35px;
          height: 35px;

          display: flex;
          align-items: center;
          justify-content: center;

          border: 1px solid rgba(32,255,85,.3);

          color: var(--accent);

          font-size: 17px;

          transition: .3s ease;
        }

        .car-card:hover .card-arrow {
          background: var(--accent);
          color: #041006;
          transform: rotate(45deg);
        }

        .car-subtitle {
          margin-top: 9px;

          color: var(--muted);

          font-size: 11px;
          line-height: 1.7;
        }

        .card-divider {
          height: 1px;
          width: 100%;

          margin: 19px 0;

          background: rgba(150,255,170,.15);
        }

        .features {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 17px 12px;
        }

        .feature {
          display: flex;
          flex-direction: column;
          gap: 5px;
          min-width: 0;
        }

        .feature strong {
          color: var(--accent);

          font-size: 12px;
          font-weight: 800;
        }

        .feature span {
          color: #aab8ad;

          font-size: 10px;
          line-height: 1.5;
        }

        .gallery-hint {
          display: flex;
          align-items: center;
          gap: 12px;

          margin-top: 13px;

          color: #aab8ad;

          font-size: 8px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .gallery-hint > span:last-child {
          color: var(--accent);
          font-size: 16px;
        }

        .hint-line {
          width: 35px;
          height: 1px;
          background: var(--accent);
        }

        .empty-collection {
          padding: 65px 20px;

          text-align: center;

          background: rgba(5,12,8,.8);
          border: 1px solid var(--border);
        }

        .empty-collection > span {
          color: var(--accent);
          font-size: 55px;
          font-weight: 900;
          font-style: italic;
        }

        .empty-collection h3 {
          margin: 15px 0 8px;
          font-size: 20px;
        }

        .empty-collection p {
          color: var(--muted);
          font-size: 12px;
        }

        .cars-closing {
          position: relative;

          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;

          margin-top: 65px;
          padding: 32px;

          background: rgba(5,12,8,.78);

          border: 1px solid var(--border);

          overflow: hidden;
        }

        .cars-closing h2 {
          margin: 13px 0 9px;

          color: #f5f7f5;

          font-size: 29px;
          font-weight: 900;
        }

        .cars-closing h2 span {
          color: var(--accent);
        }

        .cars-closing p {
          max-width: 520px;

          color: var(--muted);

          font-size: 12px;
          line-height: 1.8;
        }

        .closing-mark {
          color: rgba(32,255,85,.16);

          font-size: 100px;
          font-weight: 900;
          font-style: italic;
          letter-spacing: -10px;
        }

        .detail-navigation {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 18px;

          margin-bottom: 25px;
        }

        .back-button {
          display: inline-flex;
          align-items: center;
          gap: 12px;

          padding: 10px 0;

          background: transparent;
          border: 0;

          color: #e7eee8;

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;

          cursor: pointer;
          transition: color .2s ease;
        }

        .back-button span {
          color: var(--accent);
          font-size: 18px;
        }

        .back-button:hover {
          color: var(--accent);
        }

        .car-tabs {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .car-tabs button {
          padding: 10px 16px;

          background: rgba(5,12,8,.8);

          border: 1px solid var(--border);

          color: var(--muted);

          font-size: 10px;
          font-weight: 800;

          cursor: pointer;
          transition: .2s ease;
        }

        .car-tabs button:hover,
        .car-tabs button.selected {
          background: var(--accent);
          border-color: var(--accent);
          color: #041006;
        }

        .detail-image {
          position: relative;

          width: 100%;
          aspect-ratio: 16 / 9;
          max-height: 580px;

          overflow: hidden;

          background: #101714;

          border: 1px solid var(--border);

          box-shadow:
            0 20px 60px rgba(0,0,0,.25),
            0 0 35px rgba(32,255,85,.06);
        }

        .detail-image {
          position: relative;
          isolation: isolate;
        }

        .detail-image-track {
          display: flex;
          width: 100%;
          height: 100%;
          transition: transform .55s cubic-bezier(.22,.75,.25,1);
          will-change: transform;
        }

        .detail-image-slide {
          flex: 0 0 100%;
          width: 100%;
          height: 100%;
          min-width: 100%;
          overflow: hidden;
        }

        .detail-image img {
          display: block;
          width: 100%;
          height: 100%;
          max-width: none;
          object-fit: cover;
          margin: 0;
          padding: 0;
          border: 0;
        }

        .slider-arrow {
          position: absolute;
          z-index: 4;
          top: 50%;
          transform: translateY(-50%);
          width: 46px;
          height: 46px;
          display: grid;
          place-items: center;
          border: 1px solid rgba(32,255,85,.65);
          border-radius: 50%;
          background: rgba(3,12,6,.72);
          color: #20ff55;
          font-size: 32px;
          line-height: 1;
          cursor: pointer;
          transition: background .2s ease, color .2s ease, scale .2s ease;
          backdrop-filter: blur(8px);
        }

        .slider-arrow:hover {
          background: #20ff55;
          color: #041006;
          scale: 1.08;
        }

        .slider-arrow-left { left: 18px; }
        .slider-arrow-right { right: 18px; }

        .slider-pagination {
          position: absolute;
          z-index: 5;
          left: 50%;
          bottom: 20px;
          transform: translateX(-50%);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 9px 13px;
          border: 1px solid rgba(255,255,255,.15);
          border-radius: 30px;
          background: rgba(0,0,0,.48);
          backdrop-filter: blur(8px);
        }

        .slider-pagination button {
          width: 8px;
          height: 8px;
          padding: 0;
          border: 0;
          border-radius: 20px;
          background: rgba(255,255,255,.5);
          cursor: pointer;
          transition: width .25s ease, background .25s ease;
        }

        .slider-pagination button.active {
          width: 25px;
          background: #20ff55;
        }

        .slider-counter {
          position: absolute;
          z-index: 5;
          right: 20px;
          bottom: 20px;
          padding: 8px 11px;
          border: 1px solid rgba(255,255,255,.18);
          background: rgba(0,0,0,.48);
          color: #fff;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
          backdrop-filter: blur(8px);
        }

        .detail-image-overlay {
          position: absolute;
          inset: 0;

          background:
            linear-gradient(
              180deg,
              rgba(0,0,0,.2),
              transparent 40%,
              rgba(0,0,0,.55)
            );

          pointer-events: none;
        }

        .detail-image-label {
          position: absolute;
          top: 20px;
          left: 20px;

          color: white;

          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .detail-image-number {
          position: absolute;
          right: 22px;
          bottom: 20px;

          color: white;

          font-size: 22px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .detail-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;

          margin-top: 38px;
        }

        .detail-heading h1 {
          margin: 13px 0 8px;

          color: #f5f7f5;

          font-size: clamp(42px, 6vw, 65px);
          font-weight: 900;
          letter-spacing: -2px;
        }

        .detail-heading h1 span {
          color: var(--accent);
        }

        .detail-heading p {
          color: var(--muted);
          font-size: 13px;
        }

        .detail-number {
          color: rgba(32,255,85,.16);

          font-size: 95px;
          font-weight: 900;
          font-style: italic;
          letter-spacing: -10px;
        }

        .detail-description {
          margin-top: 32px;
          padding: 25px;

          background: rgba(5,12,8,.75);

          border-left: 3px solid var(--accent);
        }

        .detail-description p {
          max-width: 850px;

          margin-top: 15px;

          color: #c2cec5;

          font-size: 14px;
          line-height: 1.95;
        }

        .detail-features {
          margin-top: 55px;
        }

        .detail-section-heading {
          margin-bottom: 25px;
        }

        .detail-section-heading h2 {
          margin: 12px 0 9px;

          color: #f5f7f5;

          font-size: 30px;
          font-weight: 900;
        }

        .detail-section-heading h2 span {
          color: var(--accent);
        }

        .detail-section-heading > p {
          color: var(--muted);
          font-size: 12px;
          line-height: 1.7;
        }

        .specification-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 13px;
        }

        .spec-card {
          position: relative;

          min-height: 145px;

          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          gap: 8px;

          padding: 20px;

          background: rgba(5,12,8,.86);

          border: 1px solid var(--border);

          transition: .25s ease;
        }

        .spec-card:hover {
          border-color: var(--accent);
          transform: translateY(-4px);
        }

        .spec-number {
          position: absolute;
          top: 15px;
          right: 15px;

          color: rgba(32,255,85,.55);

          font-size: 10px;
          font-weight: 900;
        }

        .spec-card strong {
          color: var(--accent);
          font-size: 17px;
        }

        .spec-caption {
          color: var(--muted);
          font-size: 11px;
        }

        .technical-section {
          margin-top: 60px;
        }

        .technical-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }

        .technical-item {
          display: flex;
          align-items: center;
          gap: 15px;

          min-width: 0;

          padding: 19px;

          background: rgba(5,12,8,.8);

          border: 1px solid var(--border);

          transition: border-color .2s ease;
        }

        .technical-item:hover {
          border-color: rgba(32,255,85,.5);
        }

        .technical-number {
          color: var(--accent);

          font-size: 10px;
          font-weight: 900;
        }

        .technical-label {
          flex: 1;

          color: var(--muted);

          font-size: 12px;
        }

        .technical-item strong {
          max-width: 55%;

          color: #eaf2eb;

          font-size: 12px;
          font-weight: 800;
          text-align: right;

          overflow-wrap: anywhere;
        }

        .bottom-back {
          margin-top: 35px;
        }

        .cars-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;

          margin-top: 45px;
          padding: 19px 0 5px;

          border-top: 1px solid rgba(150,255,170,.13);
        }

        .cars-footer span {
          color: rgba(186,255,198,.55);

          font-size: 8px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        @media (max-width: 850px) {
          .cars-container {
            width: 90%;
          }

          .car-card {
            flex-basis: 320px;
            width: 320px;
          }

          .specification-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .detail-number {
            font-size: 70px;
          }
        }

        @media (max-width: 550px) {
          .cars-container {
            width: 88%;
            padding-top: 42px;
          }

          .page-heading {
            margin-bottom: 38px;
          }

          .page-heading h1 {
            font-size: 45px;
            letter-spacing: -2px;
          }

          .page-heading > p:last-of-type {
            font-size: 12px;
          }

          .collection-heading h2 {
            font-size: 26px;
          }

          .vehicle-count strong {
            font-size: 26px;
          }

          .car-card {
            flex-basis: 84vw;
            width: 84vw;
          }

          .car-image {
            aspect-ratio: 16 / 10;
          }

          .car-info {
            padding: 20px;
          }

          .car-info h3 {
            font-size: 21px;
          }

          .explore-label {
            opacity: 1;
            transform: none;
          }

          .cars-closing {
            padding: 23px;
            margin-top: 45px;
          }

          .cars-closing h2 {
            font-size: 24px;
            line-height: 1.35;
          }

          .closing-mark {
            position: absolute;
            right: 12px;
            bottom: 0;
            font-size: 65px;
          }

          .cars-closing p {
            max-width: 85%;
          }

          .detail-navigation {
            align-items: flex-start;
            flex-direction: column;
          }

          .car-tabs {
            width: 100%;
          }

          .car-tabs button {
            flex: 1;
          }

          .detail-image {
            aspect-ratio: 4 / 3;
          }

          .slider-arrow {
            width: 38px;
            height: 38px;
            font-size: 27px;
          }

          .slider-arrow-left { left: 10px; }
          .slider-arrow-right { right: 10px; }

          .slider-pagination {
            bottom: 12px;
            gap: 7px;
            padding: 7px 10px;
          }

          .slider-counter {
            right: 10px;
            bottom: 12px;
            font-size: 8px;
          }

          .detail-heading {
            align-items: flex-start;
          }

          .detail-heading h1 {
            font-size: 43px;
          }

          .detail-number {
            font-size: 52px;
          }

          .detail-description {
            padding: 20px;
          }

          .detail-description p {
            font-size: 12px;
          }

          .specification-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }

          .spec-card {
            min-height: 125px;
            padding: 15px;
          }

          .spec-card strong {
            font-size: 14px;
          }

          .technical-grid {
            grid-template-columns: 1fr;
          }

          .technical-item {
            padding: 15px;
          }

          .background-watermark {
            font-size: 260px;
            letter-spacing: -15px;
          }

          .background-brand {
            right: 9px;
            bottom: 12px;
            font-size: 7px;
          }

          .cars-footer span {
            font-size: 7px;
            letter-spacing: 1px;
          }
        }

        @media (max-width: 360px) {
          .car-card {
            flex-basis: 82vw;
            width: 82vw;
          }

          .specification-grid {
            grid-template-columns: 1fr;
          }

          .detail-number {
            font-size: 40px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            transition-duration: .01ms !important;
            animation-duration: .01ms !important;
          }
        }

      `}</style>

    </main>
  );
}
