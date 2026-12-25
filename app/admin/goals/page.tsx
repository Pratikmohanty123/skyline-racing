import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import AdminGoalsEditor from "./AdminEditor";

async function GoalsAdminContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  const adminEmail = process.env.ADMIN_EMAIL;

  // Check authentication
  if (error || !user) {
    redirect("/admin/login");
  }

  // Check admin email
  if (
    !adminEmail ||
    user.email?.toLowerCase() !== adminEmail.toLowerCase()
  ) {
    redirect("/admin/login");
  }

  return <AdminGoalsEditor email={user.email ?? ""} />;
}

export default function GoalsAdminPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "100vh",
            background: "#050807",
            color: "#20ff55",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "18px",
            fontFamily: "Arial, sans-serif",
          }}
        >
          <div
            style={{
              fontSize: "55px",
              fontWeight: 900,
              fontStyle: "italic",
            }}
          >
            SR
          </div>

          <p
            style={{
              fontSize: "11px",
              fontWeight: 900,
              letterSpacing: "3px",
            }}
          >
            LOADING SKYLINE GOALS EDITOR...
          </p>

          <div
            style={{
              width: "130px",
              height: "2px",
              background:
                "linear-gradient(90deg, transparent, #20ff55, transparent)",
            }}
          />
        </main>
      }
    >
      <GoalsAdminContent />
    </Suspense>
  );
}