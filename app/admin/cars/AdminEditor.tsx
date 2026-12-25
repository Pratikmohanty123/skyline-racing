"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type Pair = [string, string];

type Car = {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  image: string;
  galleryImages: string[];
  imageZoom: number;
  imageX: number;
  imageY: number;
  features: Pair[];
  specifications: Pair[];
};

type CarsContent = {
  eyebrow: string;
  title: string;
  description: string;
  cars: Car[];
};

const makeCar = (id: string): Car => ({
  id,
  name: "New vehicle",
  subtitle: "Add vehicle subtitle",
  description: "Add your vehicle description here.",
  image: "",
  galleryImages: [],
  imageZoom: 1,
  imageX: 50,
  imageY: 50,
  features: [
    ["Electric", "Powertrain"],
    ["In-house", "Manufacturing"],
  ],
  specifications: [
    ["Vehicle", "New vehicle"],
    ["Powertrain", "Electric"],
  ],
});

const defaults: CarsContent = {
  eyebrow: "ENGINEERING · INNOVATION · PERFORMANCE",
  title: "Our cars",
  description:
    "Electric Formula Student race cars, designed, built and tested in-house.",
  cars: [
    {
      id: "sr27",
      name: "SR-27",
      subtitle: "Next-gen car, in development",
      description: "Our next-generation electric Formula Student vehicle.",
      image: "/images/sr-27.jpg",
      imageZoom: 1,
      imageX: 50,
      imageY: 50,
      features: [
        ["Electric", "Powertrain"],
        ["Lightweight", "Chassis focus"],
        ["In development", "Current status"],
        ["KIIT University", "Built by"],
      ],
      specifications: [
        ["Vehicle", "SR-27"],
        ["Powertrain", "Electric"],
        ["Category", "Formula Student"],
        ["Development", "In progress"],
      ],
      galleryImages: []
    },
    {
      id: "competition",
      name: "Competition car",
      subtitle: "Fielded at national Formula Student events",
      description: "Our Formula Student competition vehicle.",
      image: "/images/competition-car.jpg",
      imageZoom: 1,
      imageX: 50,
      imageY: 50,
      features: [
        ["Electric", "Powertrain"],
        ["In-house", "Manufacturing"],
        ["Formula Student", "Class"],
        ["India", "Competition"],
      ],
      specifications: [
        ["Vehicle", "Competition car"],
        ["Powertrain", "Electric"],
        ["Category", "Formula Student"],
        ["Manufacturing", "In-house"],
      ],
      galleryImages: []
    },
  ],
};

function normalizeCars(saved: Partial<CarsContent>): CarsContent {
  const cars = Array.isArray(saved.cars) ? saved.cars : defaults.cars;

  return {
    ...defaults,
    ...saved,
    cars: cars.map((car) => ({
      ...makeCar(car.id || crypto.randomUUID()),
      ...car,
      galleryImages: Array.isArray(car.galleryImages)
        ? car.galleryImages.filter((url): url is string => typeof url === "string" && url.length > 0).slice(0, 5)
        : (car.image ? [car.image] : []),
      imageZoom: Number(car.imageZoom ?? 1),
      imageX: Number(car.imageX ?? 50),
      imageY: Number(car.imageY ?? 50),
      features: Array.isArray(car.features) ? car.features : [],
      specifications: Array.isArray(car.specifications)
        ? car.specifications
        : [],
    })),
  };
}

type Point = { x: number; y: number };

export default function CarsAdminEditor({ email }: { email: string }) {
  const supabase = useMemo(() => createClient(), []);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const contentRef = useRef<CarsContent>(defaults);
  const previewRef = useRef<HTMLDivElement | null>(null);

  const pointers = useRef<Map<number, Point>>(new Map());

  const gestureStart = useRef<{
    distance: number;
    zoom: number;
    x: number;
    y: number;
    centerX: number;
    centerY: number;
  } | null>(null);

  const [content, setContent] = useState<CarsContent>(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [editingCarId, setEditingCarId] = useState("sr27");

  const editingCarIdRef = useRef(editingCarId);

  useEffect(() => {
    editingCarIdRef.current = editingCarId;
  }, [editingCarId]);

  // PHOTO ONLY ZOOM:
  // A native non-passive wheel listener prevents the browser from
  // scrolling or zooming the entire page while the cursor is over the photo.
  useEffect(() => {
    const preview = previewRef.current;
    if (!preview || !isEditorOpen) return;

    const onWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();

      const currentCar = contentRef.current.cars.find(
        (car) => car.id === editingCarIdRef.current
      );

      if (!currentCar || !currentCar.image) return;

      const nextZoom = Math.max(
        1,
        Math.min(4, currentCar.imageZoom - event.deltaY * 0.002)
      );

      updateCar(currentCar.id, "imageZoom", nextZoom);
    };

    preview.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      preview.removeEventListener("wheel", onWheel);
    };
  }, [editingCarId, loading, isEditorOpen]);

  function openEditor(carId: string) {
    pointers.current.clear();
    gestureStart.current = null;
    setEditingCarId(carId);
    setIsEditorOpen(true);
  }

  function closeEditor() {
    pointers.current.clear();
    gestureStart.current = null;
    setIsEditorOpen(false);
  }

  useEffect(() => {
    if (!isEditorOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeEditor();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isEditorOpen]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      try {
        const { data, error } = await supabase
          .from("site_content")
          .select("content")
          .eq("id", "cars")
          .maybeSingle();

        if (error) throw error;

        if (mounted && data?.content) {
          const loaded = normalizeCars(
            data.content as Partial<CarsContent>
          );

          contentRef.current = loaded;
          setContent(loaded);
          setEditingCarId(loaded.cars[0]?.id ?? "");
        }
      } catch (error) {
        console.error(error);

        if (mounted) {
          setMessage("Could not load saved cars content.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      mounted = false;
    };
  }, [supabase]);

  function commit(next: CarsContent) {
    contentRef.current = next;
    setContent(next);
  }

  function updateTop(
    field: "eyebrow" | "title" | "description",
    value: string
  ) {
    commit({
      ...contentRef.current,
      [field]: value,
    });
  }

  function updateCar(
    carId: string,
    field: keyof Car,
    value: string | number
  ) {
    commit({
      ...contentRef.current,
      cars: contentRef.current.cars.map((car) =>
        car.id === carId ? { ...car, [field]: value } : car
      ),
    });
  }

  function updatePair(
    carId: string,
    group: "features" | "specifications",
    index: number,
    part: 0 | 1,
    value: string
  ) {
    commit({
      ...contentRef.current,
      cars: contentRef.current.cars.map((car) => {
        if (car.id !== carId) return car;

        const pairs = car[group].map((pair, i) => {
          if (i !== index) return pair;

          const updated: Pair = [...pair];
          updated[part] = value;

          return updated;
        });

        return {
          ...car,
          [group]: pairs,
        };
      }),
    });
  }

  function addPair(
    carId: string,
    group: "features" | "specifications"
  ) {
    commit({
      ...contentRef.current,
      cars: contentRef.current.cars.map((car) =>
        car.id === carId
          ? {
              ...car,
              [group]: [...car[group], ["New item", "Add value"]],
            }
          : car
      ),
    });
  }

  function removePair(
    carId: string,
    group: "features" | "specifications",
    index: number
  ) {
    commit({
      ...contentRef.current,
      cars: contentRef.current.cars.map((car) =>
        car.id === carId
          ? {
              ...car,
              [group]: car[group].filter((_, i) => i !== index),
            }
          : car
      ),
    });
  }

  function addCar() {
    const id = `car-${crypto.randomUUID()}`;

    commit({
      ...contentRef.current,
      cars: [...contentRef.current.cars, makeCar(id)],
    });

    openEditor(id);
    setMessage("New vehicle created. Add its details and photo.");
  }

  function removeCar(carId: string) {
    if (
      !window.confirm(
        "Delete this car? Publish to make the deletion live."
      )
    ) {
      return;
    }

    const remaining = contentRef.current.cars.filter(
      (car) => car.id !== carId
    );

    commit({
      ...contentRef.current,
      cars: remaining,
    });

    if (editingCarId === carId) {
      setEditingCarId(remaining[0]?.id ?? "");
      closeEditor();
    }

    setMessage("Car removed from draft. Publish to apply the change.");
  }

  async function uploadCarImages(
    event: React.ChangeEvent<HTMLInputElement>,
    carId: string
  ) {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    const currentCar = contentRef.current.cars.find((car) => car.id === carId);
    if (!currentCar) {
      event.target.value = "";
      return;
    }

    const existingImages = currentCar.galleryImages?.length
      ? currentCar.galleryImages
      : currentCar.image
        ? [currentCar.image]
        : [];

    if (existingImages.length + files.length > 5) {
      setMessage(`A car can have up to 5 photos. You can add ${Math.max(0, 5 - existingImages.length)} more.`);
      event.target.value = "";
      return;
    }

    if (files.some((file) => !file.type.startsWith("image/"))) {
      setMessage("Please select image files only.");
      event.target.value = "";
      return;
    }

    if (files.some((file) => file.size > 10 * 1024 * 1024)) {
      setMessage("Each image must be smaller than 10 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setMessage(`Uploading ${files.length} photo${files.length > 1 ? "s" : ""}...`);

    try {
      const uploadedUrls: string[] = [];

      for (const file of files) {
        const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `cars/${carId}/${crypto.randomUUID()}.${extension}`;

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

        uploadedUrls.push(data.publicUrl);
      }

      const latestCar = contentRef.current.cars.find((car) => car.id === carId);
      const latestImages = latestCar?.galleryImages?.length
        ? latestCar.galleryImages
        : latestCar?.image
          ? [latestCar.image]
          : [];
      const nextImages = [...latestImages, ...uploadedUrls].slice(0, 5);

      commit({
        ...contentRef.current,
        cars: contentRef.current.cars.map((car) =>
          car.id === carId
            ? {
                ...car,
                galleryImages: nextImages,
                image: car.image || nextImages[0] || "",
                imageZoom: car.image ? car.imageZoom : 1,
                imageX: car.image ? car.imageX : 50,
                imageY: car.image ? car.imageY : 50,
              }
            : car
        ),
      });

      setMessage(`${uploadedUrls.length} photo${uploadedUrls.length > 1 ? "s" : ""} uploaded. Choose a cover photo, then publish.`);
    } catch (error) {
      console.error(error);
      setMessage(error instanceof Error ? error.message : "Photo upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function setMainCarImage(carId: string, imageUrl: string) {
    commit({
      ...contentRef.current,
      cars: contentRef.current.cars.map((car) =>
        car.id === carId
          ? {
              ...car,
              image: imageUrl,
              imageZoom: 1,
              imageX: 50,
              imageY: 50,
            }
          : car
      ),
    });
    setMessage("Cover photo selected. Publish to make the change live.");
  }

  function removeCarImage(carId: string, imageUrl: string) {
    const car = contentRef.current.cars.find((item) => item.id === carId);
    if (!car) return;

    const currentImages = car.galleryImages?.length
      ? car.galleryImages
      : car.image
        ? [car.image]
        : [];
    const nextImages = currentImages.filter((url) => url !== imageUrl);
    const removedMainImage = car.image === imageUrl;

    commit({
      ...contentRef.current,
      cars: contentRef.current.cars.map((item) =>
        item.id === carId
          ? {
              ...item,
              galleryImages: nextImages,
              image: removedMainImage ? (nextImages[0] ?? "") : item.image,
              imageZoom: removedMainImage ? 1 : item.imageZoom,
              imageX: removedMainImage ? 50 : item.imageX,
              imageY: removedMainImage ? 50 : item.imageY,
            }
          : item
      ),
    });
    setMessage("Photo removed from the draft. Publish to apply the change.");
  }

    function distance(a: Point, b: Point) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function midpoint(a: Point, b: Point) {
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    };
  }

  // One finger / mouse drag moves only the photo.
  // Two fingers pinch to zoom only the photo.
  function handlePointerDown(
    event: PointerEvent<HTMLDivElement>,
    car: Car
  ) {
    event.preventDefault();
    event.stopPropagation();

    event.currentTarget.setPointerCapture(event.pointerId);

    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const points = [...pointers.current.values()];

    if (points.length === 1) {
      gestureStart.current = {
        distance: 0,
        zoom: car.imageZoom,
        x: car.imageX,
        y: car.imageY,
        centerX: points[0].x,
        centerY: points[0].y,
      };
    } else if (points.length === 2) {
      const center = midpoint(points[0], points[1]);

      gestureStart.current = {
        distance: distance(points[0], points[1]),
        zoom: car.imageZoom,
        x: car.imageX,
        y: car.imageY,
        centerX: center.x,
        centerY: center.y,
      };
    }
  }

  function handlePointerMove(
    event: PointerEvent<HTMLDivElement>,
    car: Car
  ) {
    if (!pointers.current.has(event.pointerId)) return;

    event.preventDefault();
    event.stopPropagation();

    pointers.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    const points = [...pointers.current.values()];
    const start = gestureStart.current;

    if (!start) return;

    const rect = event.currentTarget.getBoundingClientRect();

    if (points.length === 1) {
      const dx = points[0].x - start.centerX;
      const dy = points[0].y - start.centerY;

      const zoomFactor = Math.max(car.imageZoom - 1, 0.25);
      updateCar(
        car.id,
        "imageX",
        Math.max(
          0,
          Math.min(100, start.x - (dx / rect.width) * (50 / zoomFactor))
        )
      );

      updateCar(
        car.id,
        "imageY",
        Math.max(
          0,
          Math.min(100, start.y - (dy / rect.height) * (50 / zoomFactor))
        )
      );
    }

    if (points.length >= 2) {
      const newDistance = distance(points[0], points[1]);
      const center = midpoint(points[0], points[1]);

      const newZoom = Math.max(
        1,
        Math.min(
          4,
          start.zoom *
            (newDistance / Math.max(start.distance, 1))
        )
      );

      const dx = center.x - start.centerX;
      const dy = center.y - start.centerY;

      updateCar(car.id, "imageZoom", newZoom);

      const zoomFactor = Math.max(newZoom - 1, 0.25);
      updateCar(
        car.id,
        "imageX",
        Math.max(
          0,
          Math.min(100, start.x - (dx / rect.width) * (50 / zoomFactor))
        )
      );

      updateCar(
        car.id,
        "imageY",
        Math.max(
          0,
          Math.min(100, start.y - (dy / rect.height) * (50 / zoomFactor))
        )
      );
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);

    const remaining = [...pointers.current.values()];

    if (remaining.length === 1) {
      const car = contentRef.current.cars.find(
        (item) => item.id === editingCarIdRef.current
      );

      if (!car) {
        gestureStart.current = null;
        return;
      }

      gestureStart.current = {
        distance: 0,
        zoom: car.imageZoom,
        x: car.imageX,
        y: car.imageY,
        centerX: remaining[0].x,
        centerY: remaining[0].y,
      };
    } else {
      gestureStart.current = null;
    }
  }

  async function publish() {
    setSaving(true);
    setMessage("Publishing cars page...");

    try {
      const { error } = await supabase
        .from("site_content")
        .upsert(
          {
            id: "cars",
            content: contentRef.current,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );

      if (error) throw error;

      setMessage("✓ Cars page published successfully!");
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

  const editingCar = content.cars.find(
    (car) => car.id === editingCarId
  );

  if (loading) {
    return (
      <main className="loading">
        LOADING SKYLINE CARS EDITOR...
      </main>
    );
  }

  return (
    <main className="admin-editor">
      <header className="editor-toolbar">
        <div className="brand">
          <strong>SKYLINE RACING</strong>
          <span> / CARS EDITOR</span>
          <small>Logged in as {email}</small>
        </div>

        <div className="toolbar-actions">
          <a href="/cars" target="_blank" rel="noreferrer" className="view-button">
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
        <div className="editor-message">{message}</div>
      )}

      <section className="workspace">
        <div className="workspace-heading">
          <div>
            <p className="kicker">LIVE PAGE PREVIEW</p>
            <h2>Cars page</h2>
          </div>

          <span className="draft-badge">
            UNPUBLISHED EDITS
          </span>
        </div>

        <div className="page-heading">
          <p
            className="eyebrow"
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) =>
              updateTop("eyebrow", e.currentTarget.innerText)
            }
          >
            {content.eyebrow}
          </p>

          <h1
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) =>
              updateTop("title", e.currentTarget.innerText)
            }
          >
            {content.title}
          </h1>

          <p
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) =>
              updateTop("description", e.currentTarget.innerText)
            }
          >
            {content.description}
          </p>
        </div>

        <div className="car-grid">
          {content.cars.map((car) => (
            <article className="car-card" key={car.id} onClick={() => openEditor(car.id)}>
              <div className="car-image">
                {car.image ? (
                  <img
                    src={car.image}
                    alt={car.name}
                    style={{
                      objectPosition: `${car.imageX}% ${car.imageY}%`,
                      transform: `scale(${car.imageZoom})`,
                    }}
                  />
                ) : (
                  <div className="empty-image">
                    <span>+</span>
                    <p>UPLOAD VEHICLE PHOTO</p>
                  </div>
                )}

                <button
                  className="image-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    openEditor(car.id);
                  }}
                >
                  EDIT VEHICLE
                </button>

                <button
                  className="delete-card-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    removeCar(car.id);
                  }}
                >
                  DELETE
                </button>

              </div>

              <div className="car-info">
                <h2>{car.name}</h2>
                <p>{car.subtitle}</p>

                <div className="features">
                  {car.features.map(([a, b], i) => (
                    <div key={i}>
                      <strong>{a}</strong>
                      <span>{b}</span>
                    </div>
                  ))}
                </div>

                <button
                  className="edit-button"
                  onClick={(event) => {
                    event.stopPropagation();
                    openEditor(car.id);
                  }}
                >
                  EDIT VEHICLE ↓
                </button>
              </div>
            </article>
          ))}

          <button
            className="add-car-card"
            onClick={addCar}
          >
            <span>+</span>
            <strong>ADD NEW CAR</strong>
            <small>Create another vehicle card</small>
          </button>
        </div>
      </section>

      {isEditorOpen && editingCar && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeEditor();
        }}>
          <section className="car-modal" role="dialog" aria-modal="true" aria-label="Edit vehicle">
            <header className="modal-header">
              <div><span className="modal-kicker">SKYLINE RACING / CARS</span>
                <h2>{editingCar.name ? "Edit Vehicle" : "Add Vehicle"}</h2>
                <p>Update vehicle information, features and photograph.</p>
              </div>
              <button className="modal-close" onClick={closeEditor} aria-label="Close editor">×</button>
            </header>
            <div className="modal-body">
          <div className="form-grid">
            <label>
              Vehicle name
              <input
                value={editingCar.name}
                onChange={(e) =>
                  updateCar(
                    editingCar.id,
                    "name",
                    e.target.value
                  )
                }
              />
            </label>

            <label>
              Subtitle
              <input
                value={editingCar.subtitle}
                onChange={(e) =>
                  updateCar(
                    editingCar.id,
                    "subtitle",
                    e.target.value
                  )
                }
              />
            </label>

            <label className="wide">
              Description
              <textarea
                rows={4}
                value={editingCar.description}
                onChange={(e) =>
                  updateCar(
                    editingCar.id,
                    "description",
                    e.target.value
                  )
                }
              />
            </label>
                        <div className="wide image-settings">
              <div className="section-label">
                PHOTO ADJUSTMENT
              </div>

              <p className="instructions">
                TOUCHSCREEN: DRAG TO MOVE · PINCH TO ZOOM
                <br />
                COMPUTER: DRAG TO MOVE · MOUSE WHEEL TO ZOOM
                <br />
                ONLY THE PHOTO WILL ZOOM. THE PAGE WILL NOT ZOOM.
              </p>

              <div
                ref={previewRef}
                className="adjustment-preview"
                onPointerDown={(e) =>
                  handlePointerDown(e, editingCar)
                }
                onPointerMove={(e) =>
                  handlePointerMove(e, editingCar)
                }
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                {editingCar.image ? (
                  <img
                    src={editingCar.image}
                    alt="Adjust vehicle photo"
                    draggable={false}
                    style={{
                      objectPosition: "50% 50%",
                      transform: `translate(${(50 - editingCar.imageX) * (editingCar.imageZoom - 1)}%, ${(50 - editingCar.imageY) * (editingCar.imageZoom - 1)}%) scale(${editingCar.imageZoom})`,
                    }}
                  />
                ) : (
                  <div className="no-image">
                    <span>+</span>
                    <p>Upload a vehicle photo first</p>
                  </div>
                )}

                <div className="drag-hint">
                  DRAG PHOTO TO ADJUST
                </div>
              </div>

              <div className="zoom-row">
                <span>PHOTO ZOOM</span>
                <strong>
                  {editingCar.imageZoom.toFixed(2)}×
                </strong>
              </div>

              <div className="zoom-buttons">
                <button
                  onClick={() =>
                    updateCar(
                      editingCar.id,
                      "imageZoom",
                      Math.max(
                        1,
                        editingCar.imageZoom - 0.1
                      )
                    )
                  }
                >
                  −
                </button>

                <button
                  onClick={() =>
                    updateCar(
                      editingCar.id,
                      "imageZoom",
                      Math.min(
                        4,
                        editingCar.imageZoom + 0.1
                      )
                    )
                  }
                >
                  +
                </button>

                <button
                  onClick={() => {
                    updateCar(editingCar.id, "imageZoom", 1);
                    updateCar(editingCar.id, "imageX", 50);
                    updateCar(editingCar.id, "imageY", 50);
                  }}
                >
                  RESET
                </button>
              </div>

              <div className="gallery-manager">
                <div className="gallery-manager-heading">
                  <strong>VEHICLE PHOTO GALLERY</strong>
                  <span>{(editingCar.galleryImages?.length || (editingCar.image ? 1 : 0))}/5 PHOTOS</span>
                </div>
                <p className="gallery-help">
                  Upload up to 5 photos. Select any thumbnail as the main cover photo used on the cars cards.
                </p>

                <div className="gallery-thumbnails">
                  {(editingCar.galleryImages?.length
                    ? editingCar.galleryImages
                    : editingCar.image
                      ? [editingCar.image]
                      : []
                  ).map((url, index) => (
                    <div className={`gallery-thumb ${editingCar.image === url ? "selected" : ""}`} key={`${url}-${index}`}>
                      <button
                        type="button"
                        className="gallery-thumb-select"
                        onClick={() => setMainCarImage(editingCar.id, url)}
                        title="Set as cover photo"
                      >
                        <img src={url} alt={`${editingCar.name} photo ${index + 1}`} />
                        {editingCar.image === url && <span className="cover-label">MAIN COVER</span>}
                      </button>
                      <button
                        type="button"
                        className="gallery-thumb-delete"
                        onClick={() => removeCarImage(editingCar.id, url)}
                        aria-label={`Remove photo ${index + 1}`}
                        title="Remove photo"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {(!editingCar.galleryImages?.length && !editingCar.image) && (
                    <div className="gallery-empty">No photos uploaded yet.</div>
                  )}
                </div>

                <button
                  className="upload-button"
                  onClick={() => fileRefs.current[editingCar.id]?.click()}
                  disabled={uploading || (editingCar.galleryImages?.length || (editingCar.image ? 1 : 0)) >= 5}
                >
                  {uploading ? "UPLOADING PHOTOS..." : "+ UPLOAD PHOTOS (UP TO 5)"}
                </button>

                <input
                  ref={(node) => {
                    fileRefs.current[editingCar.id] = node;
                  }}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => uploadCarImages(e, editingCar.id)}
                />
              </div>
            </div>

            <div className="wide">
              <div className="section-label">
                FEATURE HIGHLIGHTS
              </div>

              {editingCar.features.map(([a, b], i) => (
                <div className="pair-row" key={i}>
                  <input
                    value={a}
                    onChange={(e) =>
                      updatePair(
                        editingCar.id,
                        "features",
                        i,
                        0,
                        e.target.value
                      )
                    }
                  />

                  <input
                    value={b}
                    onChange={(e) =>
                      updatePair(
                        editingCar.id,
                        "features",
                        i,
                        1,
                        e.target.value
                      )
                    }
                  />

                  <button
                    onClick={() =>
                      removePair(
                        editingCar.id,
                        "features",
                        i
                      )
                    }
                  >
                    REMOVE
                  </button>
                </div>
              ))}

              <button
                className="add-button"
                onClick={() =>
                  addPair(editingCar.id, "features")
                }
              >
                + ADD FEATURE
              </button>
            </div>

            <div className="wide">
              <div className="section-label">
                TECHNICAL OVERVIEW
              </div>

              {editingCar.specifications.map(([a, b], i) => (
                <div className="pair-row" key={i}>
                  <input
                    value={a}
                    onChange={(e) =>
                      updatePair(
                        editingCar.id,
                        "specifications",
                        i,
                        0,
                        e.target.value
                      )
                    }
                  />

                  <input
                    value={b}
                    onChange={(e) =>
                      updatePair(
                        editingCar.id,
                        "specifications",
                        i,
                        1,
                        e.target.value
                      )
                    }
                  />

                  <button
                    onClick={() =>
                      removePair(
                        editingCar.id,
                        "specifications",
                        i
                      )
                    }
                  >
                    REMOVE
                  </button>
                </div>
              ))}

              <button
                className="add-button"
                onClick={() =>
                  addPair(editingCar.id, "specifications")
                }
              >
                + ADD SPECIFICATION
              </button>
            </div>

            <div className="wide delete-area">
              <button
                className="delete-button"
                onClick={() => removeCar(editingCar.id)}
              >
                DELETE THIS VEHICLE
              </button>
            </div>
          </div>

            </div>
            <footer className="modal-footer">
              <span>Your changes remain drafts until you publish.</span>
              <div><button className="modal-done" onClick={closeEditor}>DONE</button>
                <button className="publish-button" onClick={publish} disabled={saving || uploading}>
                  {saving ? "PUBLISHING..." : "PUBLISH CHANGES →"}
                </button></div>
            </footer>
          </section>
        </div>
      )}

      <style jsx>{`
        * {
          box-sizing: border-box;
        }

        .admin-editor {
          min-height: 100vh;
          background:
            radial-gradient(ellipse at 12% 8%, rgba(32, 255, 85, 0.12), transparent 34%),
            radial-gradient(ellipse at 88% 82%, rgba(32, 214, 75, 0.10), transparent 38%),
            linear-gradient(135deg, #06140b 0%, #0b2815 48%, #041009 100%);
          background-attachment: fixed;
          color: #f5f7f5;
          padding-top: 76px;
          padding-bottom: 40px;
        }

        .loading {
          min-height: 100vh;
          display: grid;
          place-items: center;
          background:
            radial-gradient(ellipse at 12% 8%, rgba(32, 255, 85, 0.12), transparent 34%),
            linear-gradient(135deg, #06140b 0%, #0b2815 48%, #041009 100%);
          color: #20ff55;
          font-weight: 900;
        }

        .editor-toolbar {
          min-height: 76px;
          padding: 14px 5%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
          background: rgba(6, 20, 11, 0.92);
          backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(80, 180, 100, 0.24);
          position: fixed;
          top: 0; left: 0; right: 0; width: 100%;
          z-index: 1000;
        }


        .toolbar-actions { display:flex; align-items:center; gap:12px; }
        .view-button {
          display:inline-flex; align-items:center; justify-content:center;
          padding:13px 17px; color:#b8c9bb; text-decoration:none;
          border:1px solid #344238; font-size:10px; font-weight:900;
          letter-spacing:.7px;
        }
        .view-button:hover { color:#20ff55; border-color:#20ff55; }
\n        .brand strong {
          font-size: 15px;
          letter-spacing: 2px;
        }

        .brand span {
          color: #20ff55;
          font-size: 11px;
          font-weight: 900;
        }

        .brand small {
          display: block;
          color: #8c998e;
          margin-top: 5px;
          font-size: 11px;
        }

        .publish-button {
          background: #20ff55;
          color: #031006;
          border: 0;
          padding: 14px 22px;
          font-size: 11px;
          font-weight: 950;
          cursor: pointer;
        }

        .publish-button:disabled {
          opacity: 0.5;
        }

        .editor-message {
          padding: 13px 5%;
          background: #101c13;
          color: #20ff55;
          font-size: 12px;
        }

        .workspace,
        .content-panel {
          width: min(1150px, 90%);
          margin: 38px auto 0;
        }

        .workspace-heading,
        .panel-title {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 15px;
          margin-bottom: 24px;
        }

        .kicker,
        .section-label {
          color: #61df7a;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2px;
          margin-bottom: 8px;
        }

        .workspace-heading h2,
        .panel-title h2 {
          font-size: 25px;
          font-style: italic;
          color: #f5dcd2;
        }

        .draft-badge {
          font-size: 10px;
          color: #8d9a90;
          border: 1px solid #344238;
          border-radius: 30px;
          padding: 8px 12px;
        }

        .page-heading {
          margin-bottom: 30px;
        }

        .eyebrow {
          color: #70e789;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 2.5px;
          margin-bottom: 12px;
        }

        .page-heading h1 {
          color: #f5dcd2;
          font-size: clamp(35px, 4vw, 49px);
          font-weight: 950;
          font-style: italic;
          margin-bottom: 12px;
        }

        .page-heading > p:last-child {
          color: #c0c7c0;
          font-size: 14px;
          line-height: 1.8;
        }

        [contenteditable="true"]:hover,
        [contenteditable="true"]:focus {
          outline: 1px dashed #20ff55;
          outline-offset: 4px;
        }

        .car-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
        }

        .car-card {
          background: rgba(8, 14, 10, 0.91);
          border: 1px solid rgba(255, 255, 255, 0.09);
          border-radius: 11px;
          overflow: hidden;
        }

        .car-image {
          height: 260px;
          position: relative;
          background: #17231b;
          overflow: hidden;
        }

        .car-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transform-origin: center center;
        }

        .image-button,
        .delete-card-button {
          position: absolute;
          top: 14px;
          border: 0;
          padding: 10px 13px;
          font-size: 10px;
          font-weight: 950;
          cursor: pointer;
        }

        .image-button {
          right: 14px;
          background: #20d64b;
          color: #071009;
        }

        .delete-card-button {
          left: 14px;
          background: #c83232;
          color: white;
        }

        .empty-image {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #6ee888;
        }

        .empty-image span {
          font-size: 50px;
        }

        .empty-image p {
          font-size: 10px;
          font-weight: 900;
        }

        .car-info {
          padding: 22px;
        }

        .car-info h2 {
          color: #f5dcd2;
          font-size: 22px;
          font-style: italic;
          margin-bottom: 7px;
        }

        .car-info > p {
          color: #bfc5bf;
          font-size: 13px;
          margin-bottom: 22px;
        }

        .features {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }

        .features div {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .features strong {
          color: #43e567;
          font-size: 13px;
        }

        .features span {
          color: #aeb6ae;
          font-size: 11px;
        }

        .edit-button {
          margin-top: 20px;
          background: transparent;
          color: #69e984;
          border: 1px solid #31583a;
          padding: 10px 14px;
          font-size: 10px;
          font-weight: 900;
          cursor: pointer;
        }

        .add-car-card {
          min-height: 350px;
          background: rgba(32, 214, 75, 0.035);
          border: 2px dashed #397b48;
          border-radius: 11px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 12px;
          color: #70e789;
          cursor: pointer;
          transition: 0.25s;
        }

        .add-car-card:hover {
          background: rgba(32, 214, 75, 0.12);
          border-color: #20ff55;
          transform: translateY(-4px);
        }

        .add-car-card span {
          font-size: 65px;
          line-height: 1;
        }

        .add-car-card strong {
          font-size: 14px;
          letter-spacing: 1px;
        }

        .add-car-card small {
          color: #aab7ac;
          font-size: 11px;
        }
      
              .content-panel {
          padding: 30px;
          background: #0b110d;
          border: 1px solid #263329;
          border-radius: 12px;
        }

        .car-selector {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 25px;
        }

        .car-selector button {
          background: #111b14;
          color: #b8c4ba;
          border: 1px solid #344238;
          padding: 11px 15px;
          font-size: 11px;
          font-weight: 800;
          cursor: pointer;
        }

        .car-selector button.active {
          background: #20ff55;
          color: #061008;
          border-color: #20ff55;
        }

        .form-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
        }

        .form-grid label {
          display: flex;
          flex-direction: column;
          gap: 9px;
          color: #aeb9b0;
          font-size: 11px;
          font-weight: 800;
        }

        .form-grid input,
        .form-grid textarea {
          width: 100%;
          background: #080e0a;
          color: white;
          border: 1px solid #344238;
          border-radius: 5px;
          padding: 13px;
          outline: none;
          font-family: inherit;
          font-size: 13px;
        }

        .form-grid input:focus,
        .form-grid textarea:focus {
          border-color: #20ff55;
        }

        .form-grid textarea {
          min-height: 100px;
          resize: vertical;
        }

        .wide {
          grid-column: 1 / -1;
        }

        .image-settings {
          padding: 22px;
          background: #080e0a;
          border: 1px solid #263329;
          border-radius: 8px;
        }

        .instructions {
          color: #aab7ac;
          font-size: 11px;
          line-height: 1.9;
          margin-bottom: 17px;
        }

        .adjustment-preview {
          width: 100%;
          height: 350px;
          position: relative;
          overflow: hidden;
          isolation: isolate;
          background: #17231b;
          border: 1px solid #344238;
          border-radius: 6px;
          cursor: grab;
          touch-action: none;
          overscroll-behavior: contain;
          user-select: none;
        }

        .adjustment-preview:active {
          cursor: grabbing;
        }

        .adjustment-preview img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          transform-origin: center center;
          pointer-events: none;
          user-select: none;
          will-change: transform;
        }

        .drag-hint {
          position: absolute;
          bottom: 12px;
          left: 12px;
          background: rgba(0, 0, 0, 0.72);
          color: #20ff55;
          padding: 8px 11px;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          pointer-events: none;
        }

        .no-image {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #70e789;
        }

        .no-image span {
          font-size: 50px;
        }

        .no-image p {
          font-size: 11px;
        }

        .zoom-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 20px;
          color: #aab7ac;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 1px;
        }

        .zoom-row strong {
          color: #20ff55;
          font-size: 14px;
        }

        .zoom-buttons {
          display: flex;
          gap: 10px;
          margin-top: 12px;
        }

        .zoom-buttons button {
          min-width: 48px;
          padding: 11px 15px;
          background: #142019;
          color: #20ff55;
          border: 1px solid #36523c;
          font-size: 13px;
          font-weight: 900;
          cursor: pointer;
        }

        .zoom-buttons button:last-child {
          margin-left: auto;
          font-size: 10px;
        }

        .upload-button {
          width: 100%;
          margin-top: 17px;
          padding: 14px;
          background: #20ff55;
          color: #061008;
          border: 0;
          font-size: 11px;
          font-weight: 950;
          cursor: pointer;
        }

        .gallery-manager {
          margin-top: 18px;
          padding-top: 18px;
          border-top: 1px solid #263329;
        }
        .gallery-manager-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          color: #dce8de;
          font-size: 10px;
          letter-spacing: 1px;
          font-weight: 900;
        }
        .gallery-manager-heading span {
          color: #20ff55;
          white-space: nowrap;
        }
        .gallery-help {
          margin: 9px 0 14px;
          color: #9eaaa0;
          font-size: 11px;
          line-height: 1.6;
        }
        .gallery-thumbnails {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 10px;
        }
        .gallery-thumb {
          position: relative;
          min-width: 0;
          aspect-ratio: 1 / 1;
          border: 1px solid #344238;
          background: #101b13;
        }
        .gallery-thumb.selected {
          border: 2px solid #20ff55;
          box-shadow: 0 0 0 2px rgba(32,255,85,.12);
        }
        .gallery-thumb-select {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          padding: 0;
          border: 0;
          background: transparent;
          cursor: pointer;
          overflow: hidden;
        }
        .gallery-thumb-select img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
        }
        .cover-label {
          position: absolute;
          left: 4px;
          right: 4px;
          bottom: 4px;
          padding: 5px 3px;
          background: #20ff55;
          color: #061008;
          font-size: 8px;
          font-weight: 950;
          text-align: center;
          letter-spacing: .5px;
        }
        .gallery-thumb-delete {
          position: absolute;
          top: 4px;
          right: 4px;
          width: 23px;
          height: 23px;
          border: 1px solid rgba(255,255,255,.25);
          border-radius: 50%;
          background: rgba(90,12,12,.92);
          color: #fff;
          font-size: 17px;
          line-height: 1;
          cursor: pointer;
          z-index: 2;
        }
        .gallery-empty {
          grid-column: 1 / -1;
          padding: 18px;
          border: 1px dashed #344238;
          color: #8f9c91;
          font-size: 11px;
          text-align: center;
        }
        .upload-button:disabled {
          opacity: .45;
          cursor: not-allowed;
        }

        .pair-row {
          display: grid;
          grid-template-columns: 1fr 1fr auto;
          gap: 10px;
          margin-bottom: 12px;
        }

        .pair-row input {
          min-width: 0;
          background: #080e0a;
          color: white;
          border: 1px solid #344238;
          padding: 12px;
          outline: none;
        }

        .pair-row input:focus {
          border-color: #20ff55;
        }

        .pair-row button {
          background: #291313;
          color: #ff8d8d;
          border: 1px solid #653333;
          padding: 0 12px;
          font-size: 9px;
          font-weight: 900;
          cursor: pointer;
        }

        .add-button {
          background: transparent;
          color: #20ff55;
          border: 1px dashed #397b48;
          padding: 11px 15px;
          font-size: 10px;
          font-weight: 900;
          cursor: pointer;
        }

        .delete-area {
          border-top: 1px solid #263329;
          padding-top: 22px;
        }

        .delete-button {
          background: #351313;
          color: #ff7777;
          border: 1px solid #713737;
          padding: 13px 18px;
          font-size: 10px;
          font-weight: 900;
          cursor: pointer;
        }

        .no-cars {
          color: #aab7ac;
          padding: 30px 0;
          font-size: 13px;
        }

        .bottom-publish {
          display: flex;
          justify-content: flex-end;
          margin-top: 25px;
        }


        /* Popup workflow mirrors Team editor; existing car cards are unchanged. */
        .modal-backdrop { position:fixed; inset:0; z-index:2000; display:grid; place-items:center; padding:24px; background:rgba(0,0,0,.82); backdrop-filter:blur(8px); }
        .car-modal { width:min(1100px,100%); max-height:min(92vh,950px); display:flex; flex-direction:column; overflow:hidden; background:#080f0a; border:1px solid rgba(32,255,85,.28); border-radius:12px; box-shadow:0 25px 90px rgba(0,0,0,.65); }
        .modal-header { flex:0 0 auto; display:flex; justify-content:space-between; align-items:flex-start; gap:20px; padding:24px 28px; background:#0c160f; border-bottom:1px solid #263329; }
        .modal-kicker { color:#20ff55; font-size:10px; font-weight:900; letter-spacing:2px; }
        .modal-header h2 { margin:9px 0 5px; color:#f5dcd2; font-size:25px; font-style:italic; }
        .modal-header p { margin:0; color:#9eaaa0; font-size:12px; }
        .modal-close { width:40px; height:40px; flex:0 0 auto; border:1px solid #3a5140; background:#111d14; color:#20ff55; font-size:28px; line-height:1; cursor:pointer; }
        .modal-body { overflow-y:auto; overscroll-behavior:contain; padding:25px 28px; }
        .modal-footer { flex:0 0 auto; display:flex; justify-content:space-between; align-items:center; gap:15px; padding:16px 28px; background:#0c160f; border-top:1px solid #263329; }
        .modal-footer > span { color:#9eaaa0; font-size:11px; }
        .modal-footer > div { display:flex; gap:10px; }
        .modal-done { padding:13px 20px; color:#c5d0c7; background:transparent; border:1px solid #405344; font-size:10px; font-weight:900; cursor:pointer; }
        .car-card { cursor:pointer; }

        @media (max-width: 750px) {
          .modal-backdrop { padding:8px; }
          .car-modal { max-height:96vh; }
          .modal-header, .modal-body { padding:18px; }
          .modal-footer { align-items:stretch; flex-direction:column; padding:14px 18px; }
          .modal-footer > div { width:100%; }
          .modal-footer button { flex:1; }

          .car-grid {
            grid-template-columns: 1fr;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .wide {
            grid-column: auto;
          }

          .content-panel {
            padding: 18px;
          }

          .adjustment-preview {
            height: 260px;
          }

          .gallery-thumbnails {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .pair-row {
            grid-template-columns: 1fr 1fr;
          }

          .pair-row button {
            grid-column: 1 / -1;
            padding: 10px;
          }

          .workspace,
          .content-panel {
            width: 92%;
          }
        }
      `}</style>
    </main>
  );
}