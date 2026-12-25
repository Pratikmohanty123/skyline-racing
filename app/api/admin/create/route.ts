import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const SUPER_ADMIN_EMAIL = "bathulakhageshwar@gmail.com";

// ==========================================
// VERIFY SUPER ADMIN
// ==========================================

async function verifySuperAdmin() {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false as const,
      response: NextResponse.json(
        { error: "Unauthorized. Please log in." },
        { status: 401 }
      ),
    };
  }

  if (
    user.email?.trim().toLowerCase() !== SUPER_ADMIN_EMAIL
  ) {
    return {
      success: false as const,
      response: NextResponse.json(
        { error: "Only the Super Admin can manage administrators." },
        { status: 403 }
      ),
    };
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("role, is_active")
    .eq("user_id", user.id)
    .maybeSingle();

  if (
    adminError ||
    !admin ||
    admin.role !== "super_admin" ||
    admin.is_active !== true
  ) {
    console.error("Super Admin verification failed:", adminError);

    return {
      success: false as const,
      response: NextResponse.json(
        {
          error: "Your Super Admin account is not registered or active in admin_users.",
          database_error: adminError?.message,
        },
        { status: 403 }
      ),
    };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      success: false as const,
      response: NextResponse.json(
        {
          error: "Missing Supabase server configuration.",
          details: "Check NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.",
        },
        { status: 500 }
      ),
    };
  }

  const adminClient = createSupabaseClient(
    supabaseUrl,
    serviceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  return {
    success: true as const,
    user,
    adminClient,
  };
}

// ==========================================
// GET: LIST ADMINISTRATORS
// ==========================================

export async function GET() {
  try {
    const result = await verifySuperAdmin();

    if (!result.success) {
      return result.response;
    }

    const { data, error } = await result.adminClient
      .from("admin_users")
      .select("user_id, email, role, is_active, created_at, created_by")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Administrator retrieval error:", error);

      return NextResponse.json(
        {
          error: "Could not retrieve administrator accounts.",
          database_error: error.message,
          error_code: error.code,
          error_details: error.details,
          error_hint: error.hint,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      administrators: data ?? [],
    });
  } catch (error) {
    console.error("Admin list error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}

// ==========================================
// POST: CREATE REGULAR ADMINISTRATOR
// ==========================================

export async function POST(request: Request) {
  try {
    const result = await verifySuperAdmin();

    if (!result.success) {
      return result.response;
    }

    const { user, adminClient } = result;

    let body: {
      email?: unknown;
      password?: unknown;
    };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password =
      typeof body.password === "string"
        ? body.password
        : "";

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (email === SUPER_ADMIN_EMAIL) {
      return NextResponse.json(
        { error: "The Super Admin account cannot be recreated as a regular administrator." },
        { status: 400 }
      );
    }

    if (password.length < 8 || password.length > 72) {
      return NextResponse.json(
        { error: "Password must contain between 8 and 72 characters." },
        { status: 400 }
      );
    }

    // Check whether this email already exists in admin_users.
    const { data: existingAdmin, error: existingError } =
      await adminClient
        .from("admin_users")
        .select("email")
        .eq("email", email)
        .maybeSingle();

    if (existingError) {
      return NextResponse.json(
        {
          error: "Could not check existing administrator.",
          database_error: existingError.message,
          error_code: existingError.code,
          error_details: existingError.details,
          error_hint: existingError.hint,
        },
        { status: 500 }
      );
    }

    if (existingAdmin) {
      return NextResponse.json(
        { error: "An administrator with this email already exists." },
        { status: 409 }
      );
    }

    // Create Supabase Auth account.
    const {
      data: createdUser,
      error: createError,
    } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

    if (createError || !createdUser.user) {
      return NextResponse.json(
        {
          error: createError?.message || "Could not create administrator account.",
        },
        { status: 400 }
      );
    }

    // Insert administrator into database.
    const { error: insertError } = await adminClient
      .from("admin_users")
      .insert({
        user_id: createdUser.user.id,
        email,
        role: "admin",
        is_active: true,
        created_by: user.id,
      });

    if (insertError) {
      console.error("Admin database registration failed:", insertError);

      // Roll back Auth account.
      const { error: rollbackError } =
        await adminClient.auth.admin.deleteUser(createdUser.user.id);

      if (rollbackError) {
        console.error("Account rollback failed:", rollbackError);
      }

      return NextResponse.json(
        {
          error: "Database registration failed.",
          database_error: insertError.message,
          error_code: insertError.code,
          error_details: insertError.details,
          error_hint: insertError.hint,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Administrator account created successfully.",
        administrator: {
          user_id: createdUser.user.id,
          email,
          role: "admin",
          is_active: true,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Admin creation error:", error);

    return NextResponse.json(
      {
        error: "An unexpected server error occurred.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// ==========================================
// DELETE: DELETE REGULAR ADMINISTRATOR
// ==========================================

export async function DELETE(request: Request) {
  try {
    const result = await verifySuperAdmin();

    if (!result.success) {
      return result.response;
    }

    const { user, adminClient } = result;

    let body: { user_id?: unknown };

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid request data." },
        { status: 400 }
      );
    }

    const targetUserId =
      typeof body.user_id === "string"
        ? body.user_id.trim()
        : "";

    if (!targetUserId) {
      return NextResponse.json(
        { error: "Administrator ID is required." },
        { status: 400 }
      );
    }

    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: "You cannot delete your own Super Admin account." },
        { status: 400 }
      );
    }

    const { data: targetAdmin, error: targetError } =
      await adminClient
        .from("admin_users")
        .select("user_id, email, role")
        .eq("user_id", targetUserId)
        .maybeSingle();

    if (targetError) {
      return NextResponse.json(
        {
          error: "Could not find administrator.",
          database_error: targetError.message,
          error_code: targetError.code,
        },
        { status: 500 }
      );
    }

    if (!targetAdmin) {
      return NextResponse.json(
        { error: "Administrator account not found." },
        { status: 404 }
      );
    }

    if (
      targetAdmin.role === "super_admin" ||
      targetAdmin.email.trim().toLowerCase() === SUPER_ADMIN_EMAIL
    ) {
      return NextResponse.json(
        { error: "The Super Admin account cannot be deleted." },
        { status: 403 }
      );
    }

    const { error: deleteError } =
      await adminClient.auth.admin.deleteUser(targetUserId);

    if (deleteError) {
      console.error("Administrator deletion error:", deleteError);

      return NextResponse.json(
        {
          error: "Could not delete administrator account.",
          details: deleteError.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Administrator deleted successfully.",
      deleted_user_id: targetUserId,
    });
  } catch (error) {
    console.error("Admin deletion error:", error);

    return NextResponse.json(
      {
        error: "An unexpected server error occurred.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}