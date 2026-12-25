import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import CarsAdminEditor from "./AdminEditor";

export const metadata = {
  title: "Cars Manager | Skyline Racing Admin",
  description: "Manage Skyline Racing cars and vehicle information.",
};

async function CarsAdminContent() {
  // Run authentication dynamically instead of during prerendering.
  await connection();

  const supabase = await createClient();

  // Check Supabase authentication.
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/admin/login");
  }

  // Verify administrator account in the database.
  const {
    data: admin,
    error: adminError,
  } = await supabase
    .from("admin_users")
    .select("role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  // Reject unauthorized or inactive accounts.
  if (
    adminError ||
    !admin ||
    admin.is_active !== true ||
    !["super_admin", "admin"].includes(admin.role)
  ) {
    redirect("/admin/login?error=unauthorized");
  }

  // Authorized administrator.
  return <CarsAdminEditor email={user.email ?? ""} />;
}

export default function CarsAdminPage() {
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
          LOADING CARS EDITOR...
        </main>
      }
    >
      <CarsAdminContent />
    </Suspense>
  );
}