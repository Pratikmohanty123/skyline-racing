"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AdminLogin() {
  const router = useRouter();

  // Create Supabase client only once.
  const [supabase] = useState(() => createClient());

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Avoid new Date() during prerendering.
  const [currentYear, setCurrentYear] = useState("2026");

  useEffect(() => {
    setCurrentYear(String(new Date().getFullYear()));
  }, []);

  async function handleLogin(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const { data, error: loginError } =
        await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

      if (loginError) {
        console.error(
          "Supabase login error:",
          loginError.message
        );

        setError(
          loginError.message === "Invalid login credentials"
            ? "Invalid email or password. Please check your credentials."
            : loginError.message
        );

        setLoading(false);
        return;
      }

      if (!data.user) {
        setError("Login failed. Please try again.");
        setLoading(false);
        return;
      }

      // Successful login.
      router.replace("/admin");
      router.refresh();

    } catch (err) {
      console.error("Unexpected login error:", err);

      setError(
        "Something went wrong. Please try again."
      );

      setLoading(false);
    }
  }

  return (
    <main className="login-page">

      {/* BACKGROUND GLOW */}

      <div className="background-glow glow-one" />
      <div className="background-glow glow-two" />

      {/* LOGIN CARD */}

      <section className="login-card">

        {/* BRAND */}

        <div className="brand">

          <div className="brand-icon">
            SR
          </div>

          <div>
            <h1>SKYLINE RACING</h1>
            <p>ADMINISTRATION PORTAL</p>
          </div>

        </div>

        <div className="divider" />

        {/* HEADING */}

        <div className="heading">

          <span className="eyebrow">
            SECURE ACCESS
          </span>

          <h2>Welcome back.</h2>

          <p>
            Sign in to manage your website, team information and racing
            content.
          </p>

        </div>

        {/* LOGIN FORM */}

        <form onSubmit={handleLogin}>

          <label htmlFor="email">
            ADMIN EMAIL
          </label>

          <div className="input-wrapper">

            <span className="input-icon">
              ✉
            </span>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              autoComplete="username"
              required
            />

          </div>

          <label htmlFor="password">
            PASSWORD
          </label>

          <div className="input-wrapper">

            <span className="input-icon">
              ◆
            </span>

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() =>
                setShowPassword((previous) => !previous)
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
            >
              {showPassword ? "HIDE" : "SHOW"}
            </button>

          </div>

          {/* ERROR MESSAGE */}

          {error && (
            <div
              className="error-message"
              role="alert"
            >
              <span>!</span>
              {error}
            </div>
          )}

          {/* LOGIN BUTTON */}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >

            {loading ? (
              <>
                <span className="loader" />
                AUTHENTICATING...
              </>
            ) : (
              <>
                SIGN IN
                <span>→</span>
              </>
            )}

          </button>

        </form>

        {/* SECURITY NOTE */}

        <div className="security-note">

          <span className="security-dot" />

          Protected administrator access

        </div>

      </section>

      {/* FOOTER */}

      <footer>
        © {currentYear} SKYLINE RACING
        <span>·</span>
        BUILT FOR PERFORMANCE
      </footer>

      <style jsx>{`

        * {
          box-sizing: border-box;
        }

        .login-page {
          min-height: 100vh;
          width: 100%;

          display: flex;
          align-items: center;
          justify-content: center;

          padding: 30px 20px 75px;

          position: relative;
          overflow: hidden;

          background:
            radial-gradient(
              circle at 15% 15%,
              rgba(30, 255, 90, 0.09),
              transparent 35%
            ),
            radial-gradient(
              circle at 85% 85%,
              rgba(30, 255, 90, 0.07),
              transparent 35%
            ),
            linear-gradient(
              135deg,
              #050806,
              #0b120d 55%,
              #030504
            );

          color: white;
        }

        /* BACKGROUND GLOW */

        .background-glow {
          position: absolute;

          width: 350px;
          height: 350px;

          border-radius: 50%;

          filter: blur(120px);

          background: rgba(32, 255, 85, 0.09);

          pointer-events: none;
        }

        .glow-one {
          top: -150px;
          left: -100px;
        }

        .glow-two {
          bottom: -150px;
          right: -100px;
        }

        /* LOGIN CARD */

        .login-card {
          width: 100%;
          max-width: 460px;

          padding: 42px;

          position: relative;
          z-index: 2;

          background: rgba(13, 20, 15, 0.94);

          border: 1px solid rgba(255, 255, 255, 0.09);

          border-radius: 18px;

          box-shadow:
            0 30px 100px rgba(0, 0, 0, 0.5);

          backdrop-filter: blur(20px);
        }

        /* BRAND */

        .brand {
          display: flex;
          align-items: center;
          gap: 14px;
        }

        .brand-icon {
          width: 48px;
          height: 48px;

          display: flex;
          align-items: center;
          justify-content: center;

          background: #20ff55;
          color: #061009;

          font-size: 17px;
          font-weight: 1000;
          font-style: italic;

          border-radius: 9px;

          flex-shrink: 0;
        }

        .brand h1 {
          font-size: 15px;
          letter-spacing: 2px;
          font-weight: 900;
          margin: 0;
        }

        .brand p {
          color: #20ff55;

          font-size: 9px;
          letter-spacing: 2.5px;
          font-weight: 800;

          margin: 6px 0 0;
        }

        /* DIVIDER */

        .divider {
          height: 1px;

          background: rgba(255, 255, 255, 0.09);

          margin: 32px 0;
        }

        /* HEADING */

        .eyebrow {
          color: #20ff55;

          font-size: 10px;
          letter-spacing: 3px;
          font-weight: 900;
        }

        .heading h2 {
          font-size: 36px;
          letter-spacing: -1.5px;

          margin: 12px 0 9px;

          font-weight: 900;
        }

        .heading p {
          color: #87928a;

          font-size: 13px;
          line-height: 1.7;

          margin: 0 0 30px;
        }

        /* FORM */

        form label {
          display: block;

          color: #aab5ac;

          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.7px;

          margin: 22px 0 10px;
        }

        /* INPUTS */

        .input-wrapper {
          height: 54px;

          display: flex;
          align-items: center;
          gap: 12px;

          padding: 0 15px;

          border: 1px solid #27332a;
          border-radius: 9px;

          background: #080e09;

          transition: 0.2s ease;
        }

        .input-wrapper:focus-within {
          border-color: #20ff55;

          box-shadow:
            0 0 0 3px rgba(32, 255, 85, 0.08);
        }

        .input-icon {
          color: #20ff55;
          font-size: 15px;
        }

        .input-wrapper input {
          width: 100%;
          min-width: 0;

          border: none;
          outline: none;

          background: transparent;

          color: white;
          font-size: 13px;
        }

        .input-wrapper input::placeholder {
          color: #58645b;
        }

        /* PASSWORD TOGGLE */

        .password-toggle {
          border: none;
          background: transparent;

          color: #20ff55;

          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;

          cursor: pointer;
        }

        /* ERROR */

        .error-message {
          display: flex;
          align-items: flex-start;
          gap: 10px;

          padding: 12px;
          margin-top: 20px;

          background: rgba(255, 65, 65, 0.08);

          border: 1px solid rgba(255, 65, 65, 0.25);

          border-radius: 8px;

          color: #ff8585;

          font-size: 12px;
          line-height: 1.5;
        }

        .error-message span {
          font-weight: 900;
        }

        /* LOGIN BUTTON */

        .login-button {
          width: 100%;
          height: 55px;

          margin-top: 27px;

          border: none;
          border-radius: 9px;

          background: #20ff55;
          color: #061009;

          font-size: 11px;
          font-weight: 1000;
          letter-spacing: 2px;

          cursor: pointer;

          display: flex;
          justify-content: center;
          align-items: center;
          gap: 15px;

          transition: 0.2s ease;
        }

        .login-button:hover:not(:disabled) {
          background: #55ff7c;

          transform: translateY(-2px);

          box-shadow:
            0 10px 30px rgba(32, 255, 85, 0.15);
        }

        .login-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .login-button span:not(.loader) {
          font-size: 20px;
        }

        /* LOADER */

        .loader {
          width: 15px;
          height: 15px;

          border: 2px solid rgba(0, 0, 0, 0.25);

          border-top-color: #061009;

          border-radius: 50%;

          animation: spin 0.7s linear infinite;
        }

        /* SECURITY */

        .security-note {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 9px;

          color: #68766b;

          font-size: 10px;

          margin-top: 27px;
        }

        .security-dot {
          width: 7px;
          height: 7px;

          background: #20ff55;

          border-radius: 50%;

          box-shadow: 0 0 10px #20ff55;
        }

        /* FOOTER */

        footer {
          position: absolute;

          bottom: 25px;
          left: 0;
          right: 0;

          text-align: center;

          color: #536057;

          font-size: 9px;
          letter-spacing: 2px;
          font-weight: 800;
        }

        footer span {
          margin: 0 10px;
          color: #20ff55;
        }

        /* ANIMATION */

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* RESPONSIVE */

        @media (max-width: 520px) {

          .login-card {
            padding: 28px 22px;
          }

          .heading h2 {
            font-size: 30px;
          }

          footer {
            font-size: 8px;
            letter-spacing: 1.3px;
          }

        }

      `}</style>

    </main>
  );
}