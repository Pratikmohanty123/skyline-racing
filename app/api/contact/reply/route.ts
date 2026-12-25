
import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";

function jsonError(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status }
  );
}

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing Supabase server configuration.");
  }

  return createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function authorizeAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      response: jsonError("Please log in again.", 401),
    };
  }

  const adminClient = createAdminClient();

  const { data: admin, error: adminError } = await adminClient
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
    console.error("Admin authorization error:", adminError);

    return {
      response: jsonError("Administrator access denied.", 403),
    };
  }

  return { user, adminClient };
}

async function getRegisteredAdminEmails(adminClient: any) {
  const { data, error } = await adminClient
    .from("admin_users")
    .select("user_id")
    .eq("is_active", true)
    .in("role", ["super_admin", "admin"]);

  if (error) {
    console.error("Admin list error:", error);
    throw new Error("Unable to retrieve administrator accounts.");
  }

  const emails = await Promise.all(
    (data ?? []).map(async (admin: any) => {
      const { data: result, error } =
        await adminClient.auth.admin.getUserById(admin.user_id);

      if (error) {
        console.error("Admin email lookup error:", error);
        return null;
      }

      return result.user?.email?.trim().toLowerCase() ?? null;
    })
  );

  return [...new Set(emails.filter(Boolean))] as string[];
}

export async function GET() {
  try {
    const auth = await authorizeAdmin();

    if ("response" in auth) return auth.response;

    const senders = await getRegisteredAdminEmails(
      auth.adminClient
    );

    return NextResponse.json({
      success: true,
      senders,
    });
  } catch (error) {
    console.error("Sender API error:", error);

    return jsonError(
      error instanceof Error
        ? error.message
        : "Unable to load senders.",
      500
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authorizeAdmin();

    if ("response" in auth) return auth.response;

    const body = await request.json();

    const enquiryId = String(body?.enquiryId ?? "").trim();
    const subject = String(body?.subject ?? "").trim();
    const message = String(body?.message ?? "").trim();

    const requestedFrom = String(body?.from ?? "")
      .trim()
      .toLowerCase();

    if (!enquiryId || !subject || !message || !requestedFrom) {
      return jsonError(
        "Please complete all reply fields.",
        400
      );
    }

    if (subject.length > 200 || message.length > 20000) {
      return jsonError("Your reply is too long.", 400);
    }

    // Verify administrator sender.
    const registeredEmails = await getRegisteredAdminEmails(
      auth.adminClient
    );

    if (!registeredEmails.includes(requestedFrom)) {
      return jsonError(
        "This sender is not an active registered administrator.",
        403
      );
    }

    // Retrieve original enquiry.
    const { data: enquiry, error: enquiryError } =
      await auth.adminClient
        .from("contact_enquiries")
        .select("id, name, email, status")
        .eq("id", enquiryId)
        .maybeSingle();

    if (enquiryError) {
      console.error("SUPABASE ENQUIRY LOOKUP FAILURE:", {
        message: enquiryError.message,
        code: enquiryError.code,
        details: enquiryError.details,
        hint: enquiryError.hint,
      });

      return jsonError(
        `Database enquiry lookup failed: ${enquiryError.message}`,
        500
      );
    }

    if (!enquiry) {
      return jsonError(
        "This enquiry no longer exists. Refresh your inbox.",
        404
      );
    }

    if (
      !enquiry.email ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email)
    ) {
      return jsonError(
        "The recipient email is invalid.",
        400
      );
    }

    // Resend configuration.
    const apiKey = process.env.RESEND_API_KEY;
    const verifiedSender = process.env.EMAIL_FROM;

    if (!apiKey || !verifiedSender) {
      return jsonError(
        "Configure RESEND_API_KEY and EMAIL_FROM in .env.local.",
        500
      );
    }

    const resend = new Resend(apiKey);

    // Send email.
    const { data: sent, error: sendError } =
      await resend.emails.send({
        from: verifiedSender,
        to: [enquiry.email],
        replyTo: requestedFrom,
        subject,

        text: `Hello ${enquiry.name || "there"},

${message}

Regards,
Skyline Racing Team`,

        html: `
          <div style="font-family:Arial,sans-serif;max-width:650px;margin:auto;color:#17231a;line-height:1.8;">
            <h2 style="color:#16a34a;">Skyline Racing</h2>
            <p>Hello ${escapeHtml(enquiry.name || "there")},</p>
            <div style="white-space:pre-wrap;">${escapeHtml(message)}</div>
            <br/>
            <p>Regards,<br/><strong>Skyline Racing Team</strong></p>
          </div>
        `,
      });

    if (sendError) {
      console.error("RESEND DELIVERY ERROR:", sendError);

      return jsonError(
        sendError.message || "Resend could not send the email.",
        502
      );
    }

    // Automatically mark enquiry as Completed after successful sending.
    const { error: statusError } = await auth.adminClient
      .from("contact_enquiries")
      .update({ status: "Completed" })
      .eq("id", enquiryId);

    if (statusError) {
      console.error(
        "EMAIL SENT BUT STATUS UPDATE FAILED:",
        statusError
      );

      return NextResponse.json({
        success: true,
        emailId: sent?.id ?? null,
        statusUpdated: false,
        message: `Email successfully sent to ${enquiry.email}, but the enquiry status could not be updated. Please update it manually.`,
      });
    }

    return NextResponse.json({
      success: true,
      statusUpdated: true,
      emailId: sent?.id ?? null,
      message: `Reply successfully sent to ${enquiry.email}. Enquiry automatically marked as Completed.`,
    });

  } catch (error) {
    console.error("CONTACT REPLY API FAILURE:", error);

    return jsonError(
      error instanceof Error
        ? error.message
        : "Unexpected email delivery error.",
      500
    );
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}