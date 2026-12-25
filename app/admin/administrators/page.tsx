"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Administrator = {
user_id: string;
email: string;
role: "super_admin" | "admin";
is_active: boolean;
created_at: string;
};

export default function AdministratorsPage() {
const router = useRouter();

const [administrators, setAdministrators] = useState<Administrator[]>([]);
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");

const [loading, setLoading] = useState(true);
const [creating, setCreating] = useState(false);
const [deletingId, setDeletingId] = useState<string | null>(null);
const [message, setMessage] = useState("");
const [messageType, setMessageType] = useState<"success" | "error">("success");
const [showPassword, setShowPassword] = useState(false);

const loadAdministrators = useCallback(async () => {
try {
setLoading(true);

  const response = await fetch("/api/admin/create", {
    method: "GET",
    cache: "no-store",
  });

  const result = await response.json();

  if (response.status === 401 || response.status === 403) {
    router.replace("/admin/login?error=unauthorized");
    return;
  }

  if (!response.ok) {
    throw new Error(result.error || "Could not load administrators.");
  }

  setAdministrators(result.administrators || []);
} catch (error) {
  setMessage(
    error instanceof Error
      ? error.message
      : "Something went wrong."
  );
  setMessageType("error");
} finally {
  setLoading(false);
}

}, [router]);

useEffect(() => {
loadAdministrators();
}, [loadAdministrators]);

async function createAdministrator(event: React.FormEvent<HTMLFormElement>) {
event.preventDefault();

setMessage("");

const normalizedEmail = email.trim().toLowerCase();

if (!normalizedEmail || !password) {
  setMessage("Please enter an email address and password.");
  setMessageType("error");
  return;
}

if (password.length < 8) {
  setMessage("Password must contain at least 8 characters.");
  setMessageType("error");
  return;
}

if (password.length > 72) {
  setMessage("Password cannot exceed 72 characters.");
  setMessageType("error");
  return;
}

try {
  setCreating(true);

  const response = await fetch("/api/admin/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: normalizedEmail,
      password,
    }),
  });

  const result = await response.json();

  if (response.status === 401 || response.status === 403) {
    setMessage(result.error || "Super Admin permission required.");
    setMessageType("error");
    return;
  }

  if (!response.ok) {
    throw new Error(result.error || "Account creation failed.");
  }

  setMessage("Administrator account created successfully.");
  setMessageType("success");

  setEmail("");
  setPassword("");

  await loadAdministrators();
} catch (error) {
  setMessage(
    error instanceof Error
      ? error.message
      : "Something went wrong."
  );
  setMessageType("error");
} finally {
  setCreating(false);
}

}

async function deleteAdministrator(admin: Administrator) {
  if (admin.role === "super_admin") {
    setMessage("The Super Admin account cannot be deleted.");
    setMessageType("error");
    return;
  }

  const confirmed = window.confirm(
    `Are you sure you want to permanently delete ${admin.email}?`
  );
  if (!confirmed) return;

  try {
    setDeletingId(admin.user_id);
    setMessage("");

    const response = await fetch("/api/admin/create", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: admin.user_id }),
    });
    const result = await response.json();

    if (response.status === 401 || response.status === 403) {
      setMessage(result.error || "Super Admin permission required.");
      setMessageType("error");
      return;
    }
    if (!response.ok) {
      throw new Error(result.error || "Could not delete administrator.");
    }

    setMessage("Administrator deleted successfully.");
    setMessageType("success");
    await loadAdministrators();
  } catch (error) {
    setMessage(error instanceof Error ? error.message : "Something went wrong.");
    setMessageType("error");
  } finally {
    setDeletingId(null);
  }
}

const superAdmins = administrators.filter(
(admin) => admin.role === "super_admin"
).length;

const regularAdmins = administrators.filter(
(admin) => admin.role === "admin"
).length;

const activeAdmins = administrators.filter(
(admin) => admin.is_active
).length;

return (
<main className="admin-management">
<div className="management-container">

    {/* HEADER */}
    <header className="management-header">
      <div>
        <div className="eyebrow">
          SKYLINE RACING / ADMINISTRATION
        </div>

        <h1>
          Administrator
          <span> Management.</span>
        </h1>

        <p>
          Create and monitor administrator accounts across
          the Skyline Racing platform.
        </p>
      </div>

      <button
        className="back-button"
        onClick={() => router.push("/admin")}
      >
        ← DASHBOARD
      </button>
    </header>

    {/* STATISTICS */}
    <section className="statistics">
      <div className="stat-card">
        <span>TOTAL ADMINISTRATORS</span>
        <strong>{administrators.length}</strong>
        <small>Registered accounts</small>
      </div>

      <div className="stat-card">
        <span>SUPER ADMINISTRATORS</span>
        <strong>{superAdmins}</strong>
        <small>Platform management</small>
      </div>

      <div className="stat-card">
        <span>REGULAR ADMINS</span>
        <strong>{regularAdmins}</strong>
        <small>Website management</small>
      </div>

      <div className="stat-card">
        <span>ACTIVE ACCOUNTS</span>
        <strong>{activeAdmins}</strong>
        <small>Currently enabled</small>
      </div>
    </section>

    {/* CREATE ADMIN */}
    <section className="panel create-panel">
      <div className="panel-heading">
        <div>
          <span className="section-label">ACCOUNT CREATION</span>
          <h2>Create Administrator</h2>
          <p>
            Create a new account with regular administrator permissions.
          </p>
        </div>

        <div className="secure-badge">
          <span /> SUPER ADMIN ONLY
        </div>
      </div>

      <form onSubmit={createAdministrator}>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="admin-email">EMAIL ADDRESS</label>

            <input
              id="admin-email"
              type="email"
              placeholder="administrator@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="off"
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="admin-password">PASSWORD</label>

            <div className="password-wrapper">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
              />

              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>
        </div>

        <div className="permission-note">
          <span>✓</span>
          New accounts automatically receive the regular Admin role.
          They cannot create or manage other administrators.
        </div>

        <button
          type="submit"
          className="create-button"
          disabled={creating}
        >
          {creating ? "CREATING ACCOUNT..." : "+ CREATE ADMINISTRATOR"}
        </button>
      </form>

      {message && (
        <div className={`message ${messageType}`}>
          {message}
        </div>
      )}
    </section>

    {/* ADMINISTRATOR LIST */}
    <section className="panel list-panel">
      <div className="panel-heading list-heading">
        <div>
          <span className="section-label">ACCESS DIRECTORY</span>
          <h2>Administrator Accounts</h2>
          <p>All registered administrator accounts.</p>
        </div>

        <button
          className="refresh-button"
          onClick={loadAdministrators}
          disabled={loading}
        >
          ↻ {loading ? "LOADING..." : "REFRESH"}
        </button>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="loader" />
          <p>Loading administrator accounts...</p>
        </div>
      ) : administrators.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">SR</div>
          <h3>No administrators found</h3>
          <p>Create your first administrator account above.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ADMINISTRATOR</th>
                <th>ROLE</th>
                <th>STATUS</th>
                <th>CREATED</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {administrators.map((admin) => (
                <tr key={admin.user_id}>
                  <td>
                    <div className="admin-identity">
                      <div className="avatar">
                        {admin.email.charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <strong>{admin.email}</strong>
                        <small>{admin.user_id.slice(0, 8)}...</small>
                      </div>
                    </div>
                  </td>

                  <td>
                    <span
                      className={`role-badge ${
                        admin.role === "super_admin"
                          ? "super-role"
                          : "regular-role"
                      }`}
                    >
                      {admin.role === "super_admin"
                        ? "SUPER ADMIN"
                        : "ADMIN"}
                    </span>
                  </td>

                  <td>
                    <span
                      className={`status-badge ${
                        admin.is_active ? "active" : "inactive"
                      }`}
                    >
                      <span />
                      {admin.is_active ? "ACTIVE" : "DISABLED"}
                    </span>
                  </td>

                  <td>
                    {new Date(admin.created_at).toLocaleDateString(
                      "en-IN",
                      {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      }
                    )}
                  </td>

                  <td>
                    {admin.role === "admin" ? (
                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => deleteAdministrator(admin)}
                        disabled={deletingId === admin.user_id}
                      >
                        {deletingId === admin.user_id ? "DELETING..." : "DELETE"}
                      </button>
                    ) : (
                      <span className="protected-label">PROTECTED</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>

    <footer className="management-footer">
      <span>SKYLINE RACING</span>
      <span>ADMINISTRATION CONTROL CENTRE</span>
      <span>EST. 2015</span>
    </footer>
  </div>

  <style jsx>{`
    * {
      box-sizing: border-box;
    }

    .admin-management {
      min-height: 100vh;
      padding: 55px 24px;
      background:
        radial-gradient(
          ellipse at 10% 5%,
          rgba(36, 237, 104, 0.09),
          transparent 35%
        ),
        linear-gradient(135deg, #07150b, #030805 65%, #020403);
      color: #fff;
      font-family: Arial, Helvetica, sans-serif;
    }

    .management-container {
      max-width: 1250px;
      margin: auto;
    }

    .management-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 25px;
      margin-bottom: 40px;
    }

    .eyebrow,
    .section-label {
      color: #24ed68;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 2.5px;
    }

    h1 {
      margin: 18px 0 12px;
      font-size: clamp(32px, 5vw, 55px);
      font-weight: 950;
      font-style: italic;
      letter-spacing: -2.5px;
    }

    h1 span {
      color: #24ed68;
    }

    .management-header p,
    .panel-heading p {
      color: #89968d;
      font-size: 13px;
      line-height: 1.7;
    }

    .back-button,
    .refresh-button {
      border: 1px solid rgba(255,255,255,.16);
      background: rgba(255,255,255,.04);
      color: white;
      padding: 13px 17px;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 1px;
      cursor: pointer;
      transition: .2s;
    }

    .back-button:hover,
    .refresh-button:hover {
      border-color: #24ed68;
      color: #24ed68;
    }

    .statistics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 15px;
      margin-bottom: 25px;
    }

    .stat-card,
    .panel {
      border: 1px solid rgba(255,255,255,.09);
      background: rgba(255,255,255,.025);
    }

    .stat-card {
      padding: 23px;
    }

    .stat-card span {
      display: block;
      color: #89968d;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 1.3px;
    }

    .stat-card strong {
      display: block;
      margin: 15px 0 7px;
      font-size: 37px;
      font-weight: 950;
      color: #24ed68;
    }

    .stat-card small {
      color: #89968d;
      font-size: 11px;
    }

    .panel {
      padding: 30px;
      margin-bottom: 25px;
    }

    .panel-heading {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 20px;
      margin-bottom: 28px;
    }

    .panel-heading h2 {
      margin: 12px 0 5px;
      font-size: 23px;
      font-weight: 900;
    }

    .panel-heading p {
      margin: 0;
    }

    .secure-badge {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 10px 13px;
      border: 1px solid rgba(36,237,104,.2);
      color: #24ed68;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 1px;
      white-space: nowrap;
    }

    .secure-badge span,
    .status-badge span {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #24ed68;
    }

    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
    }

    .form-field label {
      display: block;
      margin-bottom: 11px;
      color: #a7b3aa;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 1.3px;
    }

    .form-field input {
      width: 100%;
      height: 50px;
      padding: 0 15px;
      outline: none;
      border: 1px solid rgba(255,255,255,.13);
      background: #07100a;
      color: white;
      font-size: 13px;
    }

    .form-field input:focus {
      border-color: #24ed68;
    }

    .form-field input::placeholder {
      color: #68756b;
    }

    .password-wrapper {
      position: relative;
    }

    .password-wrapper input {
      padding-right: 65px;
    }

    .password-toggle {
      position: absolute;
      top: 0;
      right: 0;
      height: 50px;
      padding: 0 13px;
      border: 0;
      background: transparent;
      color: #24ed68;
      font-size: 9px;
      font-weight: 900;
      cursor: pointer;
    }

    .permission-note {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 22px 0;
      color: #9ba99e;
      font-size: 11px;
      line-height: 1.6;
    }

    .permission-note span {
      color: #24ed68;
      font-size: 17px;
    }

    .create-button {
      min-height: 48px;
      padding: 0 23px;
      border: none;
      background: #24ed68;
      color: #041008;
      font-size: 10px;
      font-weight: 950;
      letter-spacing: 1px;
      cursor: pointer;
      transition: .2s;
    }

    .create-button:hover {
      background: #fff;
      transform: translateY(-2px);
    }

    .create-button:disabled {
      opacity: .5;
      cursor: wait;
      transform: none;
    }

    .message {
      margin-top: 20px;
      padding: 14px 16px;
      font-size: 12px;
      line-height: 1.5;
    }

    .message.success {
      color: #24ed68;
      background: rgba(36,237,104,.08);
      border: 1px solid rgba(36,237,104,.2);
    }

    .message.error {
      color: #ff7777;
      background: rgba(255,70,70,.08);
      border: 1px solid rgba(255,70,70,.2);
    }

    .list-heading {
      align-items: center;
    }

    .table-wrapper {
      width: 100%;
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      white-space: nowrap;
    }

    th {
      padding: 15px;
      color: #89968d;
      font-size: 9px;
      letter-spacing: 1.3px;
      border-bottom: 1px solid rgba(255,255,255,.12);
    }

    td {
      padding: 17px 15px;
      border-bottom: 1px solid rgba(255,255,255,.07);
      color: #c8d2ca;
      font-size: 12px;
    }

    .admin-identity {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .avatar {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      background: rgba(36,237,104,.1);
      border: 1px solid rgba(36,237,104,.2);
      color: #24ed68;
      font-weight: 900;
    }

    .admin-identity strong,
    .admin-identity small {
      display: block;
    }

    .admin-identity strong {
      color: white;
      font-size: 12px;
    }

    .admin-identity small {
      margin-top: 5px;
      color: #68756b;
      font-size: 9px;
    }

    .role-badge,
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 7px 9px;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: .6px;
    }

    .super-role {
      color: #24ed68;
      background: rgba(36,237,104,.1);
    }

    .regular-role {
      color: #9eb7ff;
      background: rgba(100,130,255,.1);
    }

    .status-badge.active {
      color: #24ed68;
      background: rgba(36,237,104,.08);
    }

    .status-badge.inactive {
      color: #ff8585;
      background: rgba(255,70,70,.08);
    }

    .status-badge.inactive span {
      background: #ff8585;
    }

    .delete-button {
      padding: 9px 13px;
      border: 1px solid rgba(255, 75, 75, 0.35);
      background: rgba(255, 75, 75, 0.1);
      color: #ff7777;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 1px;
      cursor: pointer;
      transition: 0.2s;
    }

    .delete-button:hover {
      background: #ff4545;
      color: white;
    }

    .delete-button:disabled {
      opacity: 0.5;
      cursor: wait;
    }

    .protected-label {
      color: #24ed68;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 1px;
    }

    .empty-state {
      min-height: 190px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: #89968d;
      text-align: center;
    }

    .empty-state h3 {
      margin: 15px 0 5px;
      color: white;
      font-size: 16px;
    }

    .empty-state p {
      font-size: 12px;
    }

    .empty-icon {
      color: #24ed68;
      font-size: 32px;
      font-weight: 950;
      font-style: italic;
    }

    .loader {
      width: 27px;
      height: 27px;
      border: 2px solid rgba(36,237,104,.2);
      border-top-color: #24ed68;
      border-radius: 50%;
      animation: spin .8s linear infinite;
    }

    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }

    .management-footer {
      display: flex;
      justify-content: space-between;
      gap: 15px;
      padding-top: 25px;
      color: #657268;
      font-size: 9px;
      font-weight: 900;
      letter-spacing: 1.5px;
    }

    @media(max-width:850px) {
      .statistics {
        grid-template-columns: repeat(2, 1fr);
      }
    }

    @media(max-width:600px) {
      .admin-management {
        padding: 35px 15px;
      }

      .management-header {
        flex-direction: column;
      }

      .form-grid {
        grid-template-columns: 1fr;
      }

      .panel {
        padding: 20px 15px;
      }

      .panel-heading {
        flex-direction: column;
      }

      .management-footer {
        flex-wrap: wrap;
        font-size: 8px;
      }
    }
  `}</style>
</main>

);
}