import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import SponsorsAdminEditor from "./AdminEditor";

function SponsorsAdminLoading() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#050807",
        color: "#20ff55",
        fontFamily: "Arial, Helvetica, sans-serif",
        fontSize: "12px",
        fontWeight: 900,
        letterSpacing: "3px",
      }}
    >
      LOADING SPONSORS ADMIN...
    </main>
  );
}

async function SponsorsAdminContent() {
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

  return <SponsorsAdminEditor />;
}

export default function SponsorsAdminPage() {
  return (
    <Suspense fallback={<SponsorsAdminLoading />}>
      <SponsorsAdminContent />
    </Suspense>
  );
}
