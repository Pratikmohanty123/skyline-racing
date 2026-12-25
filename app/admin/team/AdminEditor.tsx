"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  ChangeEvent,
  PointerEvent,
} from "react";

import { createClient } from "@/lib/supabase/client";

type Member = {
  id: string;
  name: string;
  role: string;
  number: string;
  image: string;
  imageZoom: number;
  imageX: number;
  imageY: number;
};

type TeamContent = {
  eyebrow: string;
  title: string;
  description: string;
  members: Member[];
};

type Point = {
  x: number;
  y: number;
};

const defaults: TeamContent = {
  eyebrow: "THE PEOPLE BEHIND THE MACHINE",
  title: "The Team.",
  description:
    "The students leading Skyline Racing's engineering, strategy and operations.",
  members: [
    {
      id: "sakshi",
      name: "Sakshi",
      role: "Captain",
      number: "01",
      image: "/team/sakshi.jpg",
      imageZoom: 1,
      imageX: 50,
      imageY: 50,
    },
    {
      id: "aryan",
      name: "Aryan Mohapatra",
      role: "Vice Captain",
      number: "02",
      image: "/team/aryan.jpg",
      imageZoom: 1,
      imageX: 50,
      imageY: 50,
    },
    {
      id: "sumedha",
      name: "Sumedha Ghosh",
      role: "Team Manager",
      number: "03",
      image: "/team/sumedha.jpg",
      imageZoom: 1,
      imageX: 50,
      imageY: 50,
    },
    {
      id: "bikash",
      name: "Bikash Kumar Shah",
      role: "Technical Head",
      number: "04",
      image: "/team/bikash.jpg",
      imageZoom: 1,
      imageX: 50,
      imageY: 50,
    },
  ],
};

function makeMember(id: string): Member {
  return {
    id,
    name: "",
    role: "",
    number: "",
    image: "",
    imageZoom: 1,
    imageX: 50,
    imageY: 50,
  };
}

function makeSafeContent(
  saved: Partial<TeamContent>
): TeamContent {
  const members = Array.isArray(saved.members)
    ? saved.members
    : defaults.members;

  return {
    ...defaults,
    ...saved,
    members: members.map((member, index) => ({
      ...makeMember(member.id || crypto.randomUUID()),
      ...member,
      number:
        member.number ??
        String(index + 1).padStart(2, "0"),
      imageZoom: Number(member.imageZoom ?? 1),
      imageX: Number(member.imageX ?? 50),
      imageY: Number(member.imageY ?? 50),
    })),
  };
}

export default function TeamAdminEditor({
  email,
}: {
  email: string;
}) {
  const supabase = useMemo(
    () => createClient(),
    []
  );

  const [content, setContent] =
    useState<TeamContent>(defaults);

  const contentRef = useRef<TeamContent>(defaults);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  const [editingMemberId, setEditingMemberId] =
    useState("");

  const fileInputRef =
    useRef<HTMLInputElement>(null);

  const pointers = useRef<Map<number, Point>>(
    new Map()
  );

  const gestureStart = useRef<{
    distance: number;
    zoom: number;
    x: number;
    y: number;
    centerX: number;
    centerY: number;
  } | null>(null);

  // ---------------------------------------
  // LOAD CONTENT
  // ---------------------------------------

  useEffect(() => {
    let active = true;

    async function loadContent() {
      try {
        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "team")
          .maybeSingle();

        if (error) throw error;

        if (!active) return;

        const loaded = data?.content
          ? makeSafeContent(
              data.content as Partial<TeamContent>
            )
          : defaults;

        contentRef.current = loaded;
        setContent(loaded);
      } catch (error) {
        console.error(error);
        if (active) {
          setMessage(
            "Unable to load team content. Check Supabase permissions."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadContent();

    return () => {
      active = false;
    };
  }, [supabase]);

  // ---------------------------------------
  // UPDATE HELPERS
  // ---------------------------------------

  function commit(next: TeamContent) {
    contentRef.current = next;
    setContent(next);
  }

  function updateMember(
    id: string,
    field: keyof Member,
    value: string | number
  ) {
    commit({
      ...contentRef.current,
      members: contentRef.current.members.map(
        (member) =>
          member.id === id
            ? { ...member, [field]: value }
            : member
      ),
    });
  }

  // ---------------------------------------
  // MODAL
  // ---------------------------------------

  function openEditor(id: string) {
    pointers.current.clear();
    gestureStart.current = null;
    setEditingMemberId(id);
  }

  function closeEditor() {
    pointers.current.clear();
    gestureStart.current = null;
    setEditingMemberId("");
  }

  useEffect(() => {
    if (!editingMemberId) return;

    const previous = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeEditor();
      }
    }

    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [editingMemberId]);

  // ---------------------------------------
  // ADD MEMBER
  // ---------------------------------------

  function addMember() {
    const id = `member-${crypto.randomUUID()}`;

    const member = makeMember(id);

    member.number = String(
      contentRef.current.members.length + 1
    ).padStart(2, "0");

    commit({
      ...contentRef.current,
      members: [
        ...contentRef.current.members,
        member,
      ],
    });

    openEditor(id);
    setMessage("New member added to your draft.");
  }

  // ---------------------------------------
  // DELETE MEMBER
  // ---------------------------------------

  function deleteMember(id: string) {
    const member = contentRef.current.members.find(
      (item) => item.id === id
    );

    if (!member) return;

    if (
      !window.confirm(
        `Delete ${member.name || "this member"}?`
      )
    ) {
      return;
    }

    commit({
      ...contentRef.current,
      members: contentRef.current.members.filter(
        (item) => item.id !== id
      ),
    });

    closeEditor();
    setMessage(
      "Member removed from draft. Publish to update the website."
    );
  }

  // ---------------------------------------
  // UPLOAD PHOTO
  // ---------------------------------------

  async function uploadPhoto(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file || !editingMemberId) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select a valid image.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Image must be smaller than 10 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setMessage("Uploading photo...");

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() ||
        "jpg";

      const path =
        `team/${editingMemberId}/${crypto.randomUUID()}.${extension}`;

      const { error } = await supabase.storage
        .from("website-images")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        });

      if (error) throw error;

      const { data } = supabase.storage
        .from("website-images")
        .getPublicUrl(path);

      const id = editingMemberId;

      updateMember(id, "image", data.publicUrl);
      updateMember(id, "imageZoom", 1);
      updateMember(id, "imageX", 50);
      updateMember(id, "imageY", 50);

      setMessage("Photo uploaded successfully.");
    } catch (error) {
      console.error(error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Photo upload failed."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // ---------------------------------------
  // REMOVE PHOTO
  // ---------------------------------------

  function removePhoto(member: Member) {
    if (!member.image) return;

    if (
      !window.confirm(
        "Remove this member's photo?"
      )
    ) {
      return;
    }

    updateMember(member.id, "image", "");
    updateMember(member.id, "imageZoom", 1);
    updateMember(member.id, "imageX", 50);
    updateMember(member.id, "imageY", 50);

    setMessage(
      "Photo removed from draft. Publish to update the website."
    );
  }

  // ---------------------------------------
  // PHOTO POSITION AND ZOOM
  // ---------------------------------------

  function clamp(
    value: number,
    minimum: number,
    maximum: number
  ) {
    return Math.max(
      minimum,
      Math.min(maximum, value)
    );
  }

  function distance(a: Point, b: Point) {
    return Math.hypot(
      a.x - b.x,
      a.y - b.y
    );
  }

  function midpoint(a: Point, b: Point): Point {
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    };
  }

  function pointerDown(
    event: PointerEvent<HTMLDivElement>,
    member: Member
  ) {
    if (!member.image) return;

    event.preventDefault();

    event.currentTarget.setPointerCapture(
      event.pointerId
    );

    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const points = [
      ...pointers.current.values(),
    ];

    const center =
      points.length === 2
        ? midpoint(points[0], points[1])
        : points[0];

    gestureStart.current = {
      distance:
        points.length === 2
          ? distance(points[0], points[1])
          : 0,
      zoom: member.imageZoom,
      x: member.imageX,
      y: member.imageY,
      centerX: center.x,
      centerY: center.y,
    };
  }

  function pointerMove(
    event: PointerEvent<HTMLDivElement>,
    member: Member
  ) {
    if (!pointers.current.has(event.pointerId)) {
      return;
    }

    event.preventDefault();

    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const points = [
      ...pointers.current.values(),
    ];

    const start = gestureStart.current;

    if (!start || points.length === 0) return;

    const rect =
      event.currentTarget.getBoundingClientRect();

    let nextZoom = start.zoom;
    let nextX = start.x;
    let nextY = start.y;

    if (points.length === 1) {
      const dx = points[0].x - start.centerX;
      const dy = points[0].y - start.centerY;

      // Moving the photo left reveals its right side.
      nextX = start.x - (dx / rect.width) * 100;
      nextY = start.y - (dy / rect.height) * 100;
    }

    if (points.length >= 2) {
      const currentDistance = distance(
        points[0],
        points[1]
      );

      const center = midpoint(
        points[0],
        points[1]
      );

      nextZoom = clamp(
        start.zoom *
          (currentDistance / Math.max(start.distance, 1)),
        1,
        4
      );

      const dx = center.x - start.centerX;
      const dy = center.y - start.centerY;

      nextX = start.x - (dx / rect.width) * 100;
      nextY = start.y - (dy / rect.height) * 100;
    }

    updateMember(
      member.id,
      "imageZoom",
      nextZoom
    );

    updateMember(
      member.id,
      "imageX",
      clamp(nextX, 0, 100)
    );

    updateMember(
      member.id,
      "imageY",
      clamp(nextY, 0, 100)
    );
  }

  function pointerUp(
    event: PointerEvent<HTMLDivElement>
  ) {
    pointers.current.delete(event.pointerId);
    gestureStart.current = null;
  }

  function changeZoom(
    member: Member,
    amount: number
  ) {
    updateMember(
      member.id,
      "imageZoom",
      clamp(member.imageZoom + amount, 1, 4)
    );
  }

  // Use object-position for cropping.
  // This keeps the image inside the fixed frame
  // without stretching or exposing empty space.

  function photoStyle(member: Member) {
    return {
      objectPosition:
        `${member.imageX}% ${member.imageY}%`,
      transform: `scale(${member.imageZoom})`,
    };
  }

  // ---------------------------------------
  // PUBLISH
  // ---------------------------------------

  async function publish() {
    setSaving(true);
    setMessage("Publishing team page...");

    try {
      const { error } = await supabase
        .from("site_content")
        .upsert(
          {
            id: "team",
            content: contentRef.current,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: "id",
          }
        );

      if (error) throw error;

      setMessage(
        "✓ Team page published successfully!"
      );
    } catch (error) {
      console.error(error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Publishing failed."
      );
    } finally {
      setSaving(false);
    }
  }

  const editingMember = content.members.find(
    (member) => member.id === editingMemberId
  );

  // ---------------------------------------
  // LOADING
  // ---------------------------------------

  if (loading) {
    return (
      <main className="loading-screen">
        <div className="spinner" />
        <p>LOADING TEAM EDITOR...</p>

        <style jsx>{`
          .loading-screen {
            min-height: 100vh;
            display: grid;
            place-content: center;
            justify-items: center;
            gap: 18px;
            background: #050807;
            color: #20ff55;
            font-family: Arial, sans-serif;
            letter-spacing: 2px;
          }

          .spinner {
            width: 38px;
            height: 38px;
            border: 3px solid #183322;
            border-top-color: #20ff55;
            border-radius: 50%;
            animation: spin 0.8s linear infinite;
          }

          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
      </main>
    );
  }

  // ---------------------------------------
  // MAIN UI
  // ---------------------------------------

  return (
    <main className="team-admin">

      <header className="admin-toolbar">

        <div className="brand">
          <span className="brand-dot" />

          <div>
            <strong>SKYLINE RACING</strong>
            <small>TEAM PAGE EDITOR</small>
          </div>
        </div>

        <div className="toolbar-actions">

          <span className="admin-email">
            {email}
          </span>

          <a
            href="/team"
            target="_blank"
            rel="noreferrer"
            className="view-button"
          >
            VIEW WEBSITE ↗
          </a>

          <button
            className="publish-button"
            onClick={publish}
            disabled={saving || uploading}
          >
            {saving ? "PUBLISHING..." : "PUBLISH CHANGES"}
          </button>

        </div>

      </header>

      {message && (
        <div className="status-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}

      <section className="website-preview">

        <div className="preview-label">
          WEBSITE CONTENT EDITOR
        </div>

        <section className="team-section">

          <div className="section-heading">

            <div>
              <span className="section-kicker">
                OUR PEOPLE
              </span>

              <h2>Meet the Team</h2>
            </div>

            <span className="member-count">
              {String(content.members.length).padStart(2, "0")}
              {" "}MEMBERS
            </span>

          </div>

          <div className="members-grid">

            {content.members.map((member) => (

              <article
                key={member.id}
                className="member-card"
                onClick={() => openEditor(member.id)}
              >

                <div className="member-photo">

                  {member.image ? (
                    <img
                      src={member.image}
                      alt={member.name}
                      draggable={false}
                      style={{
                        objectPosition: `${member.imageX}% ${member.imageY}%`,
                      }}
                    />
                  ) : (
                    <div className="empty-photo">
                      <span>+</span>
                      <small>ADD PHOTO</small>
                    </div>
                  )}

                  <div className="photo-overlay">
                    <span>CLICK TO EDIT</span>
                  </div>

                  <span className="member-number">
                    {member.number}
                  </span>

                  <span className="edit-indicator">
                    ↗
                  </span>

                </div>

                <div className="member-details">
                  <h3>
                    {member.name || "Member Name"}
                  </h3>

                  <p>
                    {member.role || "Member Role"}
                  </p>
                </div>

              </article>

            ))}

            <button
              className="add-member-card"
              onClick={addMember}
            >
              <span>+</span>
              <strong>ADD NEW MEMBER</strong>
              <small>Create another team member</small>
            </button>

          </div>

        </section>

      </section>

      {/* MEMBER EDITOR POPUP */}

      {editingMember && (

        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeEditor();
            }
          }}
        >

          <div className="member-modal">

            <div className="modal-header">

              <div>
                <span className="modal-kicker">
                  SKYLINE RACING / TEAM
                </span>

                <h2>
                  {editingMember.name
                    ? "Edit Team Member"
                    : "Add Team Member"}
                </h2>

                <p>
                  Update member information and photograph.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeEditor}
              >
                ×
              </button>

            </div>

            <div className="modal-body">

              {/* PHOTO EDITOR */}

              <div className="photo-column">

                <div className="form-heading">
                  MEMBER PHOTOGRAPH
                </div>

                <div className="photo-frame">

                  {editingMember.image ? (

                    <div
                      className="photo-gesture-area"
                      onPointerDown={(event) =>
                        pointerDown(event, editingMember)
                      }
                      onPointerMove={(event) =>
                        pointerMove(event, editingMember)
                      }
                      onPointerUp={pointerUp}
                      onPointerCancel={pointerUp}
                      onLostPointerCapture={() => {
                        pointers.current.clear();
                        gestureStart.current = null;
                      }}
                      onWheelCapture={(event) => {
                        // Keep wheel/trackpad input inside this photo editor.
                        // The page and the member cards behind the modal do not zoom or scroll.
                        event.preventDefault();
                        event.stopPropagation();

                        const direction = event.deltaY < 0 ? 1 : -1;
                        const step = event.ctrlKey ? 0.15 : 0.1;

                        changeZoom(editingMember, direction * step);
                      }}
                    >

                      <img
                        src={editingMember.image}
                        alt={editingMember.name}
                        draggable={false}
                        style={photoStyle(editingMember)}
                      />

                      <span className="photo-edit-label">
                        DRAG TO REPOSITION
                      </span>

                    </div>

                  ) : (

                    <div className="empty-modal-photo">
                      <span>+</span>
                      <p>NO PHOTO SELECTED</p>
                    </div>

                  )}

                </div>

                {/* UPLOAD */}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={uploadPhoto}
                />

                <button
                  className="upload-button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                >
                  <span>↥</span>
                  {uploading
                    ? "UPLOADING PHOTO..."
                    : "UPLOAD / REPLACE PHOTO"}
                </button>

                {/* REMOVE PHOTO */}

                {editingMember.image && (

                  <button
                    className="remove-photo-button"
                    onClick={() => removePhoto(editingMember)}
                    disabled={uploading}
                  >
                    <span>▣</span>
                    REMOVE PHOTO
                  </button>

                )}

                <p className="photo-hint">
                  JPG, PNG or WEBP. Maximum 10 MB.
                  <br />
                  Photo is stored in Supabase Storage.
                </p>


              </div>

              {/* MEMBER DETAILS */}

              <div className="details-column">

                <div className="form-heading">
                  MEMBER INFORMATION
                </div>

                <label className="form-field">
                  <span>FULL NAME</span>

                  <input
                    autoFocus
                    value={editingMember.name}
                    onChange={(event) =>
                      updateMember(
                        editingMember.id,
                        "name",
                        event.target.value
                      )
                    }
                    placeholder="Enter full name"
                  />
                </label>

                <label className="form-field">
                  <span>ROLE / POSITION</span>

                  <input
                    value={editingMember.role}
                    onChange={(event) =>
                      updateMember(
                        editingMember.id,
                        "role",
                        event.target.value
                      )
                    }
                    placeholder="e.g. Captain, Engineer"
                  />
                </label>

                <label className="form-field">
                  <span>MEMBER NUMBER</span>

                  <input
                    value={editingMember.number}
                    onChange={(event) =>
                      updateMember(
                        editingMember.id,
                        "number",
                        event.target.value
                      )
                    }
                    placeholder="01"
                  />
                </label>

                <div className="member-preview">
                  <span>LIVE CARD PREVIEW</span>

                  <h3>
                    {editingMember.name || "Member Name"}
                  </h3>

                  <p>
                    {editingMember.role || "Member Role"}
                  </p>
                </div>

                <div className="modal-actions">

                  <button
                    className="done-button"
                    onClick={closeEditor}
                    disabled={uploading}
                  >
                    DONE
                  </button>

                  <button
                    className="delete-button"
                    onClick={() =>
                      deleteMember(editingMember.id)
                    }
                    disabled={uploading}
                  >
                    DELETE MEMBER
                  </button>

                </div>

                <p className="modal-note">
                  Your changes are drafts until you click
                  PUBLISH CHANGES.
                </p>

              </div>

            </div>

          </div>

        </div>

      )}

      {/* STYLES */}

      <style jsx>{`

        * {
          box-sizing: border-box;
        }

        .team-admin {
          min-height: 100vh;
          background: #050807;
          color: #f3f7f3;
          font-family: Arial, Helvetica, sans-serif;
          padding-top: 76px;
          padding-bottom: 80px;
        }

        /* Keep the admin action bar fixed while the editor page scrolls. */
        .admin-toolbar {
          min-height: 76px;
          padding: 15px 4%;
          background: #0a100c;
          border-bottom: 1px solid #1d3022;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          width: 100%;
          z-index: 1000;
          box-sizing: border-box;
        }

        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .brand-dot {
          width: 11px;
          height: 11px;
          border-radius: 50%;
          background: #20ff55;
          box-shadow: 0 0 15px #20ff55;
        }

        .brand strong,
        .brand small {
          display: block;
        }

        .brand strong {
          font-size: 13px;
          letter-spacing: 2px;
        }

        .brand small {
          margin-top: 5px;
          color: #829087;
          font-size: 9px;
          letter-spacing: 2px;
        }

        .toolbar-actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .admin-email {
          color: #8e9c91;
          font-size: 11px;
        }

        .view-button,
        .publish-button {
          min-height: 40px;
          padding: 0 17px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
          text-decoration: none;
          cursor: pointer;
        }

        .view-button {
          color: #dce8de;
          border: 1px solid #344438;
          background: transparent;
        }

        .publish-button {
          border: 1px solid #20ff55;
          background: #20ff55;
          color: #031006;
        }

        .publish-button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .status-message {
          position: fixed;
          right: 22px;
          top: 95px;
          z-index: 200;
          max-width: calc(100% - 44px);
          padding: 14px 18px;
          display: flex;
          align-items: center;
          gap: 20px;
          background: #14271a;
          border: 1px solid #20ff55;
          color: #caffd5;
          font-size: 12px;
          box-shadow: 0 10px 35px #0008;
        }

        .status-message button {
          border: 0;
          background: transparent;
          color: #20ff55;
          font-size: 22px;
          cursor: pointer;
        }

        .website-preview {
          max-width: 1600px;
          margin: auto;
          padding: 35px 5%;
        }

        .preview-label {
          display: inline-block;
          padding: 8px 12px;
          border: 1px solid #26402c;
          color: #20ff55;
          font-size: 9px;
          letter-spacing: 2px;
          margin-bottom: 35px;
        }

        .team-section {
          border-top: 0;
          padding-top: 8px;
        }

        .section-heading {
          display: flex;
          align-items: end;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 35px;
        }

        .section-kicker {
          color: #20ff55;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 3px;
        }

        .section-heading h2 {
          margin: 12px 0 0;
          font-size: clamp(28px, 4vw, 43px);
          font-weight: 900;
        }

        .member-count {
          color: #78867b;
          font-size: 10px;
          letter-spacing: 2px;
        }

        /* FIXED CARD GRID */

        .members-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 25px;
          align-items: start;
        }

        .member-card {
          min-width: 0;
          background: #0a100c;
          border: 1px solid #1d3022;
          cursor: pointer;
          overflow: hidden;
          transition: border-color .2s, transform .2s;
        }

        .member-card:hover {
          border-color: #20ff55;
          transform: translateY(-4px);
        }

        .member-photo {
          position: relative;
          width: 100%;
          aspect-ratio: 4 / 5;
          overflow: hidden;
          background: #101a13;
          isolation: isolate;
        }

        .member-photo > img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          pointer-events: none;
          user-select: none;
          -webkit-user-drag: none;
        }

        .empty-photo {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 12px;
          color: #20ff55;
        }

        .empty-photo span {
          font-size: 55px;
          font-weight: 200;
        }

        .empty-photo small {
          font-size: 9px;
          letter-spacing: 2px;
        }

        .photo-overlay {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #020805a0;
          opacity: 0;
          transition: opacity .2s;
          pointer-events: none;
        }

        .photo-overlay span {
          padding: 10px 14px;
          border: 1px solid #20ff55;
          color: #20ff55;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .member-card:hover .photo-overlay {
          opacity: 1;
        }

        .member-number {
          position: absolute;
          bottom: 13px;
          left: 13px;
          z-index: 2;
          padding: 7px 10px;
          background: #20ff55;
          color: #041008;
          font-size: 11px;
          font-weight: 900;
        }

        .edit-indicator {
          position: absolute;
          top: 13px;
          right: 13px;
          width: 30px;
          height: 30px;
          display: grid;
          place-items: center;
          background: #20ff55;
          color: #041008;
          opacity: 0;
        }

        .member-card:hover .edit-indicator {
          opacity: 1;
        }

        .member-details {
          padding: 19px 16px;
        }

        .member-details h3 {
          margin: 0;
          color: #f2f7f2;
          font-size: 17px;
          font-weight: 800;
          line-height: 1.4;
        }

        .member-details p {
          margin: 8px 0 0;
          color: #20ff55;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .add-member-card {
          min-height: 250px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          border: 1px dashed #3d6947;
          background: #09110b;
          color: #20ff55;
          cursor: pointer;
        }

        .add-member-card:hover {
          background: #122018;
          border-color: #20ff55;
        }

        .add-member-card span {
          font-size: 50px;
          font-weight: 200;
        }

        .add-member-card strong {
          font-size: 10px;
          letter-spacing: 2px;
        }

        .add-member-card small {
          color: #819087;
          font-size: 10px;
        }

        /* MODAL */

        .modal-backdrop {
          position: fixed;
          inset: 0;
          z-index: 150;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 25px;
          background: rgba(0, 0, 0, .88);
          backdrop-filter: blur(12px);
          overflow-y: auto;
        }

        .member-modal {
          width: 100%;
          max-width: 950px;
          max-height: calc(100vh - 50px);
          overflow-y: auto;
          background: #09100b;
          border: 1px solid #31533a;
          box-shadow: 0 25px 100px #000;
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          padding: 27px 30px;
          border-bottom: 1px solid #24392a;
          gap: 20px;
        }

        .modal-kicker {
          color: #20ff55;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
        }

        .modal-header h2 {
          margin: 10px 0 7px;
          font-size: 27px;
          font-weight: 900;
          color: #fff;
        }

        .modal-header p {
          margin: 0;
          color: #829087;
          font-size: 12px;
          line-height: 1.6;
        }

        .modal-close {
          width: 38px;
          height: 38px;
          flex-shrink: 0;
          border: 1px solid #405143;
          background: transparent;
          color: white;
          font-size: 25px;
          cursor: pointer;
        }

        .modal-close:hover {
          background: #20ff55;
          color: #031006;
        }

        .modal-body {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 35px;
          padding: 30px;
        }

        .form-heading {
          margin-bottom: 16px;
          color: #20ff55;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        /* PHOTO FRAME */

        .photo-frame {
          width: 100%;
          aspect-ratio: 4 / 4.7;
          position: relative;
          overflow: hidden;
          background: #101a13;
          border: 1px solid #29402e;
        }

        .photo-gesture-area {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          overflow: hidden;
          touch-action: none;
          overscroll-behavior: contain;
          overscroll-behavior-x: contain;
          overscroll-behavior-y: contain;
          cursor: grab;
          user-select: none;
          -webkit-user-select: none;
          -webkit-user-drag: none;
        }

        .photo-gesture-area:active {
          cursor: grabbing;
        }

        .photo-gesture-area img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          pointer-events: none;
          user-select: none;
          -webkit-user-drag: none;
          transform-origin: center;
          will-change: transform;
        }

        .photo-edit-label {
          position: absolute;
          left: 50%;
          bottom: 15px;
          transform: translateX(-50%);
          padding: 9px 12px;
          background: #06100bd9;
          border: 1px solid #20ff55;
          color: #20ff55;
          font-size: 9px;
          letter-spacing: 1px;
          white-space: nowrap;
          pointer-events: none;
        }

        .empty-modal-photo {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #20ff55;
          gap: 12px;
        }

        .empty-modal-photo span {
          font-size: 70px;
          font-weight: 200;
        }

        .empty-modal-photo p {
          font-size: 9px;
          letter-spacing: 2px;
        }

        /* UPLOAD / REMOVE BUTTONS */

        .upload-button,
        .remove-photo-button {
          width: 100%;
          min-height: 45px;
          margin-top: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
          transition: .2s;
        }

        .upload-button {
          border: 1px solid #20ff55;
          background: #14251a;
          color: #20ff55;
        }

        .upload-button:hover {
          background: #20ff55;
          color: #031006;
        }

        .upload-button span {
          font-size: 18px;
        }

        .remove-photo-button {
          border: 1px solid #713333;
          background: #261010;
          color: #ff7777;
        }

        .remove-photo-button:hover {
          background: #641919;
          border-color: #ff7777;
        }

        .remove-photo-button span {
          font-size: 15px;
        }

        .upload-button:disabled,
        .remove-photo-button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .photo-hint {
          display: block;
          margin-top: 10px;
          color: #78867b;
          font-size: 10px;
          line-height: 1.8;
        }

        /* DETAILS */

        .details-column {
          min-width: 0;
        }

        .form-field {
          display: block;
          margin-bottom: 22px;
        }

        .form-field span {
          display: block;
          margin-bottom: 9px;
          color: #8b9b8e;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.5px;
        }

        .form-field input {
          width: 100%;
          height: 47px;
          padding: 0 14px;
          border: 1px solid #293b2e;
          outline: none;
          background: #050a07;
          color: white;
          font-size: 13px;
        }

        .form-field input:focus {
          border-color: #20ff55;
        }

        .form-field input::placeholder {
          color: #526056;
        }

        .member-preview {
          margin-top: 30px;
          padding: 20px;
          border: 1px solid #263c2b;
          background: #0d1710;
        }

        .member-preview > span {
          color: #20ff55;
          font-size: 9px;
          letter-spacing: 2px;
          font-weight: 900;
        }

        .member-preview h3 {
          margin: 15px 0 7px;
          color: white;
          font-size: 20px;
        }

        .member-preview p {
          margin: 0;
          color: #20ff55;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2px;
          text-transform: uppercase;
        }

        .modal-actions {
          display: flex;
          gap: 12px;
          margin-top: 25px;
        }

        .modal-actions button {
          flex: 1;
          min-height: 45px;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1.5px;
          cursor: pointer;
        }

        .modal-actions button:disabled {
          opacity: .5;
          cursor: not-allowed;
        }

        .done-button {
          border: 1px solid #20ff55;
          background: #20ff55;
          color: #031006;
        }

        .done-button:hover {
          background: transparent;
          color: #20ff55;
        }

        .delete-button {
          border: 1px solid #713333;
          background: #261010;
          color: #ff7777;
        }

        .delete-button:hover {
          background: #641919;
        }

        .modal-note {
          margin-top: 18px;
          color: #78867b;
          font-size: 10px;
          line-height: 1.7;
        }

        /* RESPONSIVE */

        @media (max-width: 1050px) {
          .members-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }

        @media (max-width: 750px) {
          .team-admin {
            padding-top: 132px;
          }

          .admin-toolbar {
            min-height: 132px;
            align-items: flex-start;
            flex-direction: column;
            gap: 10px;
            padding: 12px 4%;
          }

          .toolbar-actions {
            width: 100%;
            flex-wrap: wrap;
          }

          .admin-email {
            width: 100%;
          }

          .members-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 15px;
          }

          .modal-body {
            grid-template-columns: 1fr;
          }

          .photo-column {
            max-width: 450px;
            width: 100%;
            margin: auto;
          }
        }

        @media (max-width: 480px) {
          .website-preview {
            padding: 25px 4%;
          }

          .members-grid {
            grid-template-columns: 1fr;
          }

          .section-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .view-button,
          .publish-button {
            flex: 1;
            padding: 0 9px;
            font-size: 9px;
          }

          .modal-backdrop {
            padding: 10px;
          }

          .member-modal {
            max-height: calc(100vh - 20px);
          }

          .modal-header {
            padding: 20px;
          }

          .modal-body {
            padding: 20px;
            gap: 25px;
          }

          .modal-header h2 {
            font-size: 21px;
          }

          .modal-actions {
            flex-direction: column;
          }
        }

      `}</style>

    </main>
  );
}
