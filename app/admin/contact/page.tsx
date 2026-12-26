import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import AdminEditor from "./AdminEditor";

export const metadata = {
  title: "Contact Manager | Skyline Racing Admin",
  description:
    "Manage contact enquiries and team applications.",
};

async function ContactPageContent() {
  await connection();

  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/admin/login");
  }

  const { data: admin, error: adminError } =
    await supabase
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

  return (
    <AdminEditor
      email={user.email ?? ""}
    />
  );
}

export default function AdminContactPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center">
          <p>
            Loading communication centre...
          </p>
        </main>
      }
    >
      <ContactPageContent />
    </Suspense>
  );
}