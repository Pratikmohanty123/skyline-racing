import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import TeamAdminEditor from "./AdminEditor";

export const metadata = {
  title: "Team Manager | Skyline Racing Admin",
  description: "Manage Skyline Racing team members and information.",
};

async function TeamAdminContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  // Verify login session.
  if (authError || !user) {
    redirect("/admin/login");
  }

  // Verify administrator permissions.
  const {
    data: admin,
    error: adminError,
  } = await supabase
    .from("admin_users")
    .select("role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  // Only active admins and super admins can access this page.
  if (
    adminError ||
    !admin ||
    admin.is_active !== true ||
    !["super_admin", "admin"].includes(admin.role)
  ) {
    redirect("/admin/login?error=unauthorized");
  }

  return <TeamAdminEditor email={user.email ?? ""} />;
}

export default function TeamAdminPage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#050807",
            color: "#20ff55",
            fontFamily: "Arial, sans-serif",
            fontWeight: 900,
            letterSpacing: "2px",
          }}
        >
          LOADING TEAM EDITOR...
        </main>
      }
    >
      <TeamAdminContent />
    </Suspense>
  );
}