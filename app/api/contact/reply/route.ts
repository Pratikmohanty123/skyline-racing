import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { createClient } from "@/lib/supabase/server";

// Supabase administrator client
function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing Supabase server configuration."
    );
  }

  return createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// Standard error response
function jsonError(error: string, status: number) {
  return NextResponse.json(
    { success: false, error },
    { status }
  );
}

// Verify logged-in administrator
async function authorizeAdmin() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      response: jsonError(
        "Your session has expired. Please log in again.",
        401
      ),
    };
  }

  const adminClient = createAdminClient();

  const { data: admin, error: adminError } =
    await adminClient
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
    console.error(
      "Administrator authorization failed:",
      adminError
    );

    return {
      response: jsonError(
        "Administrator access denied.",
        403
      ),
    };
  }

  return {
    user,
    adminClient,
  };
}

// Retrieve registered administrator email addresses
async function getRegisteredAdminEmails(
  adminClient: any
): Promise<string[]> {
  const { data, error } = await adminClient
    .from("admin_users")
    .select("user_id")
    .eq("is_active", true)
    .in("role", ["super_admin", "admin"]);

  if (error) {
    console.error(
      "Administrator list error:",
      error
    );

    throw new Error(
      "Unable to retrieve administrator accounts."
    );
  }

  const emails = await Promise.all(
    (data ?? []).map(async (admin: any) => {
      const { data: result, error } =
        await adminClient.auth.admin.getUserById(
          admin.user_id
        );

      if (error) {
        console.error(
          "Administrator email lookup failed:",
          error
        );

        return null;
      }

      return (
        result.user?.email
          ?.trim()
          .toLowerCase() ?? null
      );
    })
  );

  return [
    ...new Set(
      emails.filter(
        (email): email is string => Boolean(email)
      )
    ),
  ];
}

// GET: Load available sender addresses
export async function GET() {
  try {
    const auth = await authorizeAdmin();

    if ("response" in auth) {
      return auth.response;
    }

    const senders = await getRegisteredAdminEmails(
      auth.adminClient
    );

    return NextResponse.json({
      success: true,
      senders,
    });

  } catch (error) {
    console.error(
      "Sender API failure:",
      error
    );

    return jsonError(
      error instanceof Error
        ? error.message
        : "Unable to load administrator emails.",
      500
    );
  }
}

// POST: Send email reply
export async function POST(
  request: NextRequest
) {
  try {
    // 1. Verify administrator
    const auth = await authorizeAdmin();

    if ("response" in auth) {
      return auth.response;
    }

    // 2. Read request
    let body: any;

    try {
      body = await request.json();
    } catch {
      return jsonError(
        "Invalid request data.",
        400
      );
    }

    const enquiryId = String(
      body?.enquiryId ?? ""
    ).trim();

    const subject = String(
      body?.subject ?? ""
    ).trim();

    const message = String(
      body?.message ?? ""
    ).trim();

    const requestedFrom = String(
      body?.from ?? ""
    )
      .trim()
      .toLowerCase();

    // 3. Validate fields
    if (
      !enquiryId ||
      !subject ||
      !message ||
      !requestedFrom
    ) {
      return jsonError(
        "Please complete all email reply fields.",
        400
      );
    }

    if (
      subject.length > 200 ||
      message.length > 20000
    ) {
      return jsonError(
        "The email subject or message is too long.",
        400
      );
    }

    // 4. Verify sender is an active administrator
    const registeredEmails =
      await getRegisteredAdminEmails(
        auth.adminClient
      );

    if (
      !registeredEmails.includes(requestedFrom)
    ) {
      return jsonError(
        "The selected sender is not an active registered administrator.",
        403
      );
    }

    // 5. Retrieve original enquiry
    const { data: enquiry, error: enquiryError } =
      await auth.adminClient
        .from("contact_enquiries")
        .select("id, name, email, status")
        .eq("id", enquiryId)
        .maybeSingle();

    if (enquiryError) {
      console.error(
        "Enquiry lookup failed:",
        enquiryError
      );

      return jsonError(
        "Unable to retrieve the selected enquiry.",
        500
      );
    }

    if (!enquiry) {
      return jsonError(
        "This enquiry no longer exists. Refresh your inbox.",
        404
      );
    }

    // 6. Validate recipient
    const recipient = String(
      enquiry.email ?? ""
    ).trim();

    if (
      !recipient ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)
    ) {
      return jsonError(
        "The recipient email address is invalid.",
        400
      );
    }

    // 7. Check Resend configuration
    const apiKey = process.env.RESEND_API_KEY;
    const verifiedSender = process.env.EMAIL_FROM;

    if (!apiKey || !verifiedSender) {
      return jsonError(
        "Email configuration is missing. Configure RESEND_API_KEY and EMAIL_FROM in your environment variables.",
        500
      );
    }

    // 8. Initialize Resend
    const resend = new Resend(apiKey);

    // 9. Prepare email
    const safeName = escapeHtml(
      enquiry.name || "there"
    );

    const safeMessage = escapeHtml(message);

    const html = `
      <!DOCTYPE html>
      <html>
        <body style="
          margin:0;
          padding:30px;
          background:#f4f7f4;
          font-family:Arial,sans-serif;
          color:#17231a;
        ">

          <div style="
            max-width:650px;
            margin:auto;
            padding:35px;
            background:#ffffff;
            border-radius:8px;
          ">

            <h2 style="
              color:#16a34a;
              margin-top:0;
            ">
              SKYLINE RACING
            </h2>

            <p>Hello ${safeName},</p>

            <div style="
              line-height:1.8;
              white-space:pre-wrap;
            ">${safeMessage}</div>

            <br/>

            <p>
              Regards,<br/>
              <strong>Skyline Racing Team</strong>
            </p>

            <hr style="
              border:none;
              border-top:1px solid #e5e7eb;
              margin-top:30px;
            "/>

            <small style="color:#777;">
              This email was sent by Skyline Racing.
            </small>

          </div>

        </body>
      </html>
    `;

    // 10. Send email
    const { data: sent, error: sendError } =
      await resend.emails.send({
        from: verifiedSender,
        to: [recipient],
        replyTo: requestedFrom,
        subject,
        text: `Hello ${enquiry.name || "there"},

${message}

Regards,
Skyline Racing Team`,
        html,
      });

    // 11. Handle Resend errors
    if (sendError) {
      console.error(
        "RESEND EMAIL DELIVERY ERROR:",
        sendError
      );

      const errorMessage =
        sendError.message || "";

      if (
        errorMessage.toLowerCase().includes(
          "only send testing emails"
        ) ||
        errorMessage.toLowerCase().includes(
          "verify a domain"
        )
      ) {
        return jsonError(
          "Resend is currently in testing mode. Verify your domain at https://resend.com/domains and update EMAIL_FROM to use your verified domain. External email addresses cannot receive replies until this is completed.",
          502
        );
      }

      return jsonError(
        `Email delivery failed: ${
          errorMessage || "Unknown Resend error."
        }`,
        502
      );
    }

    // 12. Confirm email delivery acceptance
    if (!sent?.id) {
      return jsonError(
        "Resend did not return an email confirmation.",
        502
      );
    }

    // 13. Automatically mark enquiry as Completed
    const { error: statusError } =
      await auth.adminClient
        .from("contact_enquiries")
        .update({
          status: "Completed",
        })
        .eq("id", enquiryId);

    if (statusError) {
      console.error(
        "Email sent but status update failed:",
        statusError
      );

      return NextResponse.json({
        success: true,
        emailId: sent.id,
        statusUpdated: false,
        message:
          `Email successfully accepted by Resend for ${recipient}, but the enquiry status could not be updated. Please update it manually.`,
      });
    }

    // 14. Success response
    return NextResponse.json({
      success: true,
      emailId: sent.id,
      recipient,
      sender: verifiedSender,
      replyTo: requestedFrom,
      statusUpdated: true,
      message:
        `Reply successfully sent to ${recipient}. Enquiry automatically marked as Completed.`,
    });

  } catch (error) {
    console.error(
      "CONTACT REPLY API FAILURE:",
      error
    );

    return jsonError(
      error instanceof Error
        ? error.message
        : "Unexpected email delivery error.",
      500
    );
  }
}

// Escape HTML to prevent HTML injection
function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };

      return entities[character];
    }
  );
}
