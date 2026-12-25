import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import AdminEditor from "./AdminEditor";

async function AdminDashboardContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/admin/login");
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (
    adminError ||
    !admin ||
    admin.is_active !== true ||
    !["super_admin", "admin"].includes(admin.role)
  ) {
    redirect("/admin/login?error=unauthorized");
  }

  return <AdminEditor />;
}

function DashboardLoading() {
  return (
    <main className="loading-screen">
      <div className="loading-content">
        <div className="brand">
          <span>S</span>R
        </div>

        <div className="loading-line">
          <span />
        </div>

        <p>SKYLINE RACING</p>

        <h1>
          ENGINEERING
          <br />
          EXCELLENCE.
        </h1>

        <div className="loading-footer">
          <span>FORMULA STUDENT ELECTRIC</span>
          <span>EST. 2015</span>
        </div>
      </div>

      <style>{`
        * {
          box-sizing: border-box;
        }

        .loading-screen {
          min-height: 100vh;
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          background:
            radial-gradient(
              ellipse at 20% 50%,
              rgba(0,255,75,.13),
              transparent 45%
            ),
            linear-gradient(
              135deg,
              #06130a,
              #030805 65%,
              #020403
            );
          color: white;
          font-family: Arial, Helvetica, sans-serif;
        }

        .loading-content {
          width: min(550px,90%);
        }

        .brand {
          font-size: 76px;
          font-weight: 950;
          font-style: italic;
          letter-spacing: -9px;
          margin-bottom: 45px;
        }

        .brand span {
          color: #24ed68;
        }

        .loading-line {
          height: 2px;
          width: 100%;
          background: rgba(255,255,255,.12);
          overflow: hidden;
          margin-bottom: 30px;
        }

        .loading-line span {
          display: block;
          width: 35%;
          height: 100%;
          background: #24ed68;
          box-shadow: 0 0 15px #24ed68;
          animation: loading 1.5s ease-in-out infinite;
        }

        .loading-content > p {
          color: #24ed68;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 4px;
          margin-bottom: 25px;
        }

        .loading-content h1 {
          font-size: clamp(42px,8vw,75px);
          font-weight: 950;
          font-style: italic;
          line-height: .95;
          letter-spacing: -4px;
          margin: 0;
        }

        .loading-footer {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          margin-top: 65px;
          padding-top: 20px;
          border-top: 1px solid rgba(255,255,255,.15);
          color: #89968d;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        @keyframes loading {
          0% {
            transform: translateX(-110%);
          }

          100% {
            transform: translateX(310%);
          }
        }

        @media(max-width:500px) {
          .loading-footer {
            flex-wrap: wrap;
            font-size: 8px;
          }
        }
      `}</style>
    </main>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
