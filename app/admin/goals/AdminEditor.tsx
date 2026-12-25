"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Goal = {
  id: string;
  title: string;
  description: string;
  tag: string;
};

type GoalsContent = {
  eyebrow: string;
  title1: string;
  title2: string;
  description: string;
  visionLabel: string;
  visionTitle1: string;
  visionTitle2: string;
  visionDescription: string;
  objectivesLabel: string;
  objectivesTitle: string;
  objectivesDescription: string;
  closingLabel: string;
  closingTitle1: string;
  closingTitle2: string;
  goals: Goal[];
};

const defaultContent: GoalsContent = {
  eyebrow: "OUR VISION & OBJECTIVES",
  title1: "Driven By",
  title2: "Purpose.",
  description:
    "Building better machines, developing better engineers and pushing the boundaries of electric motorsport.",
  visionLabel: "OUR VISION",
  visionTitle1: "More Than Just",
  visionTitle2: "Racing.",
  visionDescription:
    "Our ambition goes beyond the racetrack. We aim to create innovative electric vehicles, develop engineering talent and represent Skyline Racing with excellence at every competition.",
  objectivesLabel: "OUR OBJECTIVES",
  objectivesTitle: "What We Aim For.",
  objectivesDescription:
    "Every objective represents another step towards our vision.",
  closingLabel: "THE ROAD AHEAD",
  closingTitle1: "Every Challenge.",
  closingTitle2: "One Direction.",
  goals: [
    {
      id: "1",
      title: "Engineering Excellence",
      description:
        "Design and develop high-performance electric race cars through advanced engineering, simulation and precision manufacturing.",
      tag: "ENGINEERING",
    },
    {
      id: "2",
      title: "Competition Performance",
      description:
        "Compete at national and international Formula Student events while continuously improving vehicle performance.",
      tag: "MOTORSPORT",
    },
    {
      id: "3",
      title: "Electric Innovation",
      description:
        "Explore innovative electric vehicle technologies and develop efficient, reliable and sustainable mobility solutions.",
      tag: "TECHNOLOGY",
    },
    {
      id: "4",
      title: "Continuous Learning",
      description:
        "Build practical engineering knowledge, encourage experimentation and prepare students for real-world challenges.",
      tag: "DEVELOPMENT",
    },
  ],
};

type EditableTextProps = {
  value: string;
  onChange: (value: string) => void;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  className?: string;
  multiline?: boolean;
};

function EditableText({
  value,
  onChange,
  as = "span",
  className = "",
  multiline = false,
}: EditableTextProps) {
  const [editing, setEditing] = useState(false);
  const elementRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (editing && elementRef.current) {
      elementRef.current.focus();

      const selection = window.getSelection();
      const range = document.createRange();

      range.selectNodeContents(elementRef.current);
      range.collapse(false);

      selection?.removeAllRanges();
      selection?.addRange(range);
    }
  }, [editing]);

  function finishEditing() {
    if (elementRef.current) {
      onChange(elementRef.current.innerText.trim());
    }

    setEditing(false);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape") {
      event.preventDefault();

      if (elementRef.current) {
        elementRef.current.innerText = value;
      }

      setEditing(false);
      return;
    }

    if (event.key === "Enter" && !multiline) {
      event.preventDefault();
      finishEditing();
      elementRef.current?.blur();
    }
  }

  const Tag = as;

  return (
    <Tag
      ref={elementRef as any}
      contentEditable={editing}
      suppressContentEditableWarning
      spellCheck={editing}
      onClick={() => setEditing(true)}
      onBlur={finishEditing}
      onKeyDown={handleKeyDown}
      className={`editable-text ${className} ${
        editing ? "is-editing" : ""
      }`}
    >
      {value}
    </Tag>
  );
}

export default function AdminGoalsEditor({
  email,
}: {
  email: string;
}) {
  const supabase = useMemo(() => createClient(), []);

  const [content, setContent] =
    useState<GoalsContent>(defaultContent);

  const contentRef = useRef<GoalsContent>(defaultContent);

  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState("");
  const [lastPublished, setLastPublished] = useState("");

  const [showAddPopup, setShowAddPopup] = useState(false);

  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newTag, setNewTag] = useState("");

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    let active = true;

    async function loadGoals() {
      try {
        const { data, error } = await supabase
          .from("goals_content")
          .select("content")
          .eq("id", "main")
          .maybeSingle();

        if (!active) return;

        if (!error && data?.content) {
          const saved = data.content as Partial<GoalsContent>;

          setContent({
            ...defaultContent,
            ...saved,
            goals: Array.isArray(saved.goals)
              ? saved.goals
              : defaultContent.goals,
          });
        }

        if (error) {
          console.error(
            "Unable to load Goals content:",
            error.message
          );

          setMessage("Unable to load saved Goals content.");
        }
      } catch (error) {
        console.error("Goals page loading error:", error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadGoals();

    return () => {
      active = false;
    };
  }, [supabase]);

  function updateField(
    field: keyof Omit<GoalsContent, "goals">,
    value: string
  ) {
    setContent((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function updateGoal(
    id: string,
    field: keyof Goal,
    value: string
  ) {
    setContent((previous) => ({
      ...previous,
      goals: previous.goals.map((goal) =>
        goal.id === id ? { ...goal, [field]: value } : goal
      ),
    }));
  }

  function addGoal() {
    if (
      !newTitle.trim() ||
      !newDescription.trim() ||
      !newTag.trim()
    ) {
      setMessage("Please complete all objective fields.");
      return;
    }

    const newGoal: Goal = {
      id: crypto.randomUUID(),
      title: newTitle.trim(),
      description: newDescription.trim(),
      tag: newTag.trim().toUpperCase(),
    };

    setContent((previous) => ({
      ...previous,
      goals: [...previous.goals, newGoal],
    }));

    setNewTitle("");
    setNewDescription("");
    setNewTag("");
    setShowAddPopup(false);

    setMessage("Objective added. Publish to update the website.");
  }

  function deleteGoal(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this objective?"
    );

    if (!confirmed) return;

    setContent((previous) => ({
      ...previous,
      goals: previous.goals.filter((goal) => goal.id !== id),
    }));

    setMessage("Objective deleted. Publish to save changes.");
  }

  function moveGoal(id: string, direction: -1 | 1) {
    setContent((previous) => {
      const goals = [...previous.goals];

      const index = goals.findIndex((goal) => goal.id === id);
      const nextIndex = index + direction;

      if (
        index < 0 ||
        nextIndex < 0 ||
        nextIndex >= goals.length
      ) {
        return previous;
      }

      [goals[index], goals[nextIndex]] = [
        goals[nextIndex],
        goals[index],
      ];

      return {
        ...previous,
        goals,
      };
    });
  }

  async function publishChanges() {
    setPublishing(true);
    setMessage("");

    const { error } = await supabase
      .from("goals_content")
      .upsert(
        {
          id: "main",
          content: contentRef.current,
          updated_at: new Date().toISOString(),
        },
        {
          onConflict: "id",
        }
      );

    if (error) {
      console.error("Goals publishing error:", error.message);
      setMessage(`PUBLISH FAILED: ${error.message}`);
      setPublishing(false);
      return;
    }

    setMessage("✓ GOALS PAGE PUBLISHED SUCCESSFULLY");

    setLastPublished(
      new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );

    setPublishing(false);
  }

  if (loading) {
    return (
      <main className="goals-loading">
        <span>SR</span>
        <p>LOADING OUR OBJECTIVES...</p>

        <style jsx>{`
          .goals-loading {
            min-height: 80vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #050807;
            color: #20ff55;
            gap: 15px;
          }

          span {
            font-size: 55px;
            font-weight: 900;
          }

          p {
            font-size: 10px;
            letter-spacing: 3px;
          }
        `}</style>
      </main>
    );
  }

  return (
    <main className="admin-goals-page">
      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          background: #050807;
        }

        .admin-goals-page {
          min-height: calc(100vh - 65px);
          width: 100%;
          position: relative;
          isolation: isolate;
          overflow: visible;
          background: #050807;
          color: #f5dcd2;
          font-family: Arial, Helvetica, sans-serif;
        }

        .goals-admin-toolbar {
          position: sticky;
          top: 0;
          z-index: 200;
          width: 100%;
          min-height: 65px;
          padding: 12px 5%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          background: rgba(5, 8, 7, 0.96);
          border-bottom: 1px solid rgba(32, 255, 85, 0.25);
          backdrop-filter: blur(15px);
        }

        .toolbar-brand {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .toolbar-brand strong {
          color: #20ff55;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 2px;
        }

        .toolbar-brand span {
          color: #9eaaa0;
          font-size: 9px;
          letter-spacing: 1px;
        }

        .toolbar-right {
          display: flex;
          align-items: center;
          gap: 15px;
        }

        .toolbar-email {
          color: #aab8ad;
          font-size: 10px;
        }

        .publish-button {
          padding: 13px 21px;
          border: 0;
          background: #20d64b;
          color: #041006;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .publish-button:hover {
          background: #55ff79;
          transform: translateY(-2px);
        }

        .publish-button:disabled {
          opacity: 0.6;
          cursor: wait;
          transform: none;
        }

        .publish-message {
          position: relative;
          z-index: 10;
          padding: 10px 5%;
          background: rgba(5, 12, 8, 0.95);
          color: #20ff55;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 1px;
          text-align: center;
        }

        .green-background {
          position: absolute;
          inset: 0;
          z-index: -1;
          pointer-events: none;
          background:
            linear-gradient(
              135deg,
              transparent 5%,
              rgba(0, 255, 65, 0.08) 17%,
              rgba(0, 255, 65, 0.72) 35%,
              rgba(0, 210, 48, 0.55) 48%,
              rgba(0, 150, 35, 0.25) 62%,
              transparent 82%
            ),
            linear-gradient(
              135deg,
              #050807,
              #07100a 48%,
              #050807
            );
        }

        .goals-container {
          width: min(1120px, 90%);
          margin: auto;
          padding: 60px 0 55px;
        }

        .page-heading {
          margin-bottom: 45px;
        }

        .eyebrow {
          display: flex;
          align-items: center;
          gap: 11px;
          color: #baffc6;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 2.5px;
        }

        .eyebrow-line {
          width: 27px;
          height: 2px;
          background: #20ff55;
          flex-shrink: 0;
        }

        .page-heading h1 {
          margin: 20px 0 10px;
          font-size: clamp(42px, 5vw, 58px);
          font-weight: 900;
          letter-spacing: -2px;
        }

        .page-heading h1 .heading-green {
          color: #20ff55;
        }

        .page-heading > p {
          max-width: 650px;
          color: #d0dcd2;
          font-size: 14px;
          line-height: 1.8;
        }

        .vision-section {
          display: grid;
          grid-template-columns: 1.2fr 0.8fr;
          align-items: center;
          gap: 50px;
          padding: 35px 0 50px;
          border-top: 1px solid rgba(150, 255, 170, 0.2);
          border-bottom: 1px solid rgba(150, 255, 170, 0.2);
        }

        .section-label {
          color: #20ff55;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .vision-content h2 {
          margin: 17px 0;
          font-size: clamp(38px, 5vw, 57px);
          line-height: 1.08;
          font-weight: 900;
          letter-spacing: -2px;
        }

        .vision-content h2 .vision-green {
          color: #20ff55;
        }

        .vision-content > p {
          max-width: 570px;
          color: #c5d2c8;
          font-size: 13px;
          line-height: 1.9;
        }

        .vision-mark {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 20px;
        }

        .mark-circle {
          width: 190px;
          height: 190px;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          border: 1px solid rgba(32, 255, 85, 0.65);
          border-radius: 50%;
          box-shadow:
            0 0 35px rgba(32, 255, 85, 0.12),
            inset 0 0 35px rgba(32, 255, 85, 0.08);
        }

        .mark-circle > span {
          color: #20ff55;
          font-size: 65px;
          font-weight: 900;
          font-style: italic;
        }

        .circle-line {
          position: absolute;
          width: 230px;
          height: 1px;
          background: rgba(32, 255, 85, 0.35);
          transform: rotate(-45deg);
        }

        .mark-caption {
          color: #baffc6;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 2px;
          text-align: center;
        }

        .objectives-section {
          padding-top: 50px;
        }

        .section-heading > span {
          color: #20ff55;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 2.5px;
        }

        .section-heading h2 {
          margin: 12px 0 10px;
          font-size: 30px;
          font-weight: 900;
        }

        .section-heading > p {
          color: #aab8ad;
          font-size: 12px;
          margin-bottom: 25px;
        }

        .admin-add-row {
          display: flex;
          justify-content: flex-end;
          margin: -10px 0 18px;
        }

        .add-objective-button {
          padding: 11px 17px;
          border: 1px solid rgba(32, 255, 85, 0.6);
          background: rgba(5, 12, 8, 0.8);
          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.3px;
          cursor: pointer;
          transition: 0.25s ease;
        }

        .add-objective-button:hover {
          background: #20d64b;
          color: #041006;
        }

        .goals-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 15px;
        }

        .goal-card {
          min-height: 235px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
          padding: 21px 17px;
          background: rgba(5, 12, 8, 0.86);
          border: 1px solid rgba(150, 255, 170, 0.2);
          transition: 0.3s ease;
        }

        .goal-card:hover {
          transform: translateY(-5px);
          border-color: #20ff55;
          box-shadow: 0 10px 30px rgba(0, 255, 65, 0.12);
        }

        .goal-top,
        .goal-bottom {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .goal-number {
          color: #20ff55;
          font-size: 12px;
          font-weight: 900;
        }

        .goal-tag {
          color: #aab8ad;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
          text-align: right;
        }

        .goal-content h3 {
          margin: 25px 0 12px;
          font-size: 17px;
          line-height: 1.3;
        }

        .goal-content > p {
          margin: 0;
          color: #aab8ad;
          font-size: 11px;
          line-height: 1.8;
        }

        .goal-bottom {
          margin-top: 25px;
          padding-top: 12px;
          border-top: 1px solid rgba(150, 255, 170, 0.15);
        }

        .goal-bottom > span:first-child {
          color: #8e9b91;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: 1px;
        }

        .goal-arrow {
          color: #20ff55;
          font-size: 16px;
        }

        .closing-section {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
          margin-top: 55px;
          padding: 30px;
          background: rgba(5, 12, 8, 0.75);
          border: 1px solid rgba(150, 255, 170, 0.2);
        }

        .closing-section h2 {
          margin: 12px 0 0;
          font-size: 29px;
          line-height: 1.25;
        }

        .closing-section h2 .closing-green {
          color: #20ff55;
        }

        .explore-button {
          display: inline-flex;
          align-items: center;
          gap: 20px;
          padding: 15px 20px;
          background: #20d64b;
          color: #041006;
          text-decoration: none;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
          white-space: nowrap;
          transition: 0.3s ease;
        }

        .explore-button:hover {
          background: #55ff79;
          transform: translateY(-3px);
        }

        .explore-button > span {
          font-size: 17px;
        }

        .empty {
          color: #aab8ad;
          padding: 30px;
        }

        .editable-text {
          cursor: text;
          outline: none;
          overflow-wrap: anywhere;
        }

        .editable-text:hover {
          text-decoration: underline;
          text-decoration-color: rgba(32, 255, 85, 0.65);
          text-underline-offset: 5px;
        }

        .editable-text.is-editing {
          outline: 1px dashed #20ff55;
          outline-offset: 5px;
          text-decoration: none;
          caret-color: #20ff55;
        }

        .goal-admin-controls {
          position: absolute;
          top: 8px;
          right: 8px;
          display: flex;
          gap: 5px;
          opacity: 0;
          transition: 0.2s ease;
          z-index: 5;
        }

        .goal-card:hover .goal-admin-controls,
        .goal-admin-controls:focus-within {
          opacity: 1;
        }

        .goal-control {
          width: 25px;
          height: 25px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(150, 255, 170, 0.35);
          background: #07100a;
          color: #c5d2c8;
          font-size: 12px;
          cursor: pointer;
        }

        .goal-control:hover {
          border-color: #20ff55;
          color: #20ff55;
        }

        .goal-control.delete:hover {
          border-color: #ff6464;
          color: #ff6464;
        }

        .popup-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(0, 0, 0, 0.78);
          backdrop-filter: blur(10px);
        }

        .popup {
          width: 100%;
          max-width: 500px;
          padding: 30px;
          background: #07100a;
          border: 1px solid rgba(32, 255, 85, 0.4);
          box-shadow: 0 20px 80px rgba(0, 0, 0, 0.65);
          animation: popupEnter 0.2s ease;
        }

        @keyframes popupEnter {
          from {
            opacity: 0;
            transform: translateY(12px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .popup-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 15px;
          margin-bottom: 28px;
        }

        .popup-eyebrow {
          color: #20ff55;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 2.5px;
          margin-bottom: 10px;
        }

        .popup-header h2 {
          color: #f5dcd2;
          font-size: 25px;
          font-weight: 900;
          margin: 0;
        }

        .popup-close {
          width: 32px;
          height: 32px;
          border: 1px solid rgba(150, 255, 170, 0.25);
          background: transparent;
          color: #fff;
          font-size: 20px;
          cursor: pointer;
        }

        .popup-close:hover {
          color: #20ff55;
          border-color: #20ff55;
        }

        .popup-field {
          margin-bottom: 20px;
        }

        .popup-field label {
          display: block;
          color: #baffc6;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.8px;
          margin-bottom: 9px;
        }

        .popup-field input,
        .popup-field textarea {
          width: 100%;
          padding: 13px 14px;
          background: #050807;
          color: #f5dcd2;
          border: 1px solid rgba(150, 255, 170, 0.2);
          outline: none;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 13px;
          transition: 0.2s ease;
        }

        .popup-field input:focus,
        .popup-field textarea:focus {
          border-color: #20ff55;
          box-shadow: 0 0 0 2px rgba(32, 255, 85, 0.07);
        }

        .popup-field textarea {
          min-height: 115px;
          resize: vertical;
          line-height: 1.7;
        }

        .popup-actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          margin-top: 25px;
        }

        .popup-cancel,
        .popup-submit {
          padding: 13px 18px;
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1px;
          cursor: pointer;
        }

        .popup-cancel {
          background: transparent;
          border: 1px solid rgba(150, 255, 170, 0.3);
          color: #c5d2c8;
        }

        .popup-submit {
          background: #20d64b;
          border: 1px solid #20d64b;
          color: #041006;
        }

        .popup-submit:hover {
          background: #55ff79;
        }

        @media (max-width: 850px) {
          .goals-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 550px) {
          .goals-container {
            padding: 45px 0;
          }

          .vision-section {
            grid-template-columns: 1fr;
            gap: 35px;
          }

          .mark-circle {
            width: 150px;
            height: 150px;
          }

          .mark-circle > span {
            font-size: 50px;
          }

          .goals-grid {
            grid-template-columns: 1fr;
          }

          .closing-section {
            align-items: flex-start;
            flex-direction: column;
            padding: 22px;
          }

          .closing-section h2 {
            font-size: 25px;
          }

          .goals-admin-toolbar {
            padding: 12px 4%;
          }

          .toolbar-email {
            display: none;
          }

          .publish-button {
            padding: 12px;
            font-size: 9px;
          }

          .goal-admin-controls {
            opacity: 1;
          }
        }
      `}</style>

      <div className="goals-admin-toolbar">
        <div className="toolbar-brand">
          <strong>SKYLINE RACING</strong>
          <span>GOALS / ADMIN EDITOR</span>
        </div>

        <div className="toolbar-right">
          <span className="toolbar-email">
            {email}
            {lastPublished && ` / PUBLISHED ${lastPublished}`}
          </span>

          <button
            className="publish-button"
            onClick={publishChanges}
            disabled={publishing}
          >
            {publishing ? "PUBLISHING..." : "PUBLISH CHANGES →"}
          </button>
        </div>
      </div>

      {message && (
        <div className="publish-message">{message}</div>
      )}

      <div className="green-background" />

      <div className="goals-container">
        <header className="page-heading">
          <span className="eyebrow">
            <span className="eyebrow-line" />

            <EditableText
              value={content.eyebrow}
              onChange={(value) =>
                updateField("eyebrow", value)
              }
            />
          </span>

          <h1>
            <EditableText
              value={content.title1}
              onChange={(value) =>
                updateField("title1", value)
              }
            />{" "}
            <EditableText
              className="heading-green"
              value={content.title2}
              onChange={(value) =>
                updateField("title2", value)
              }
            />
          </h1>

          <EditableText
            as="p"
            value={content.description}
            onChange={(value) =>
              updateField("description", value)
            }
            multiline
          />
        </header>

        <section className="vision-section">
          <div className="vision-content">
            <span className="section-label">
              <EditableText
                value={content.visionLabel}
                onChange={(value) =>
                  updateField("visionLabel", value)
                }
              />
            </span>

            <h2>
              <EditableText
                value={content.visionTitle1}
                onChange={(value) =>
                  updateField("visionTitle1", value)
                }
              />
              <br />
              <EditableText
                className="vision-green"
                value={content.visionTitle2}
                onChange={(value) =>
                  updateField("visionTitle2", value)
                }
              />
            </h2>

            <EditableText
              as="p"
              value={content.visionDescription}
              onChange={(value) =>
                updateField("visionDescription", value)
              }
              multiline
            />
          </div>

          <div className="vision-mark">
            <div className="mark-circle">
              <span>SR</span>
              <div className="circle-line" />
            </div>

            <span className="mark-caption">
              INNOVATE. ENGINEER. COMPETE.
            </span>
          </div>
        </section>

        <section className="objectives-section">
          <div className="section-heading">
            <span>
              <EditableText
                value={content.objectivesLabel}
                onChange={(value) => updateField("objectivesLabel", value)}
              />
            </span>
            <EditableText
              as="h2"
              value={content.objectivesTitle}
              onChange={(value) => updateField("objectivesTitle", value)}
            />
            <EditableText
              as="p"
              value={content.objectivesDescription}
              onChange={(value) =>
                updateField("objectivesDescription", value)
              }
              multiline
            />
          </div>

          <div className="admin-add-row">
            <button
              className="add-objective-button"
              onClick={() => {
                setNewTitle("");
                setNewDescription("");
                setNewTag("");
                setShowAddPopup(true);
              }}
            >
              + ADD OBJECTIVE
            </button>
          </div>

          <div className="goals-grid">
            {content.goals.map((goal, index) => (
              <article className="goal-card" key={goal.id}>
                <div className="goal-admin-controls">
                  <button
                    className="goal-control"
                    title="Move up"
                    onClick={() => moveGoal(goal.id, -1)}
                  >
                    ↑
                  </button>

                  <button
                    className="goal-control"
                    title="Move down"
                    onClick={() => moveGoal(goal.id, 1)}
                  >
                    ↓
                  </button>

                  <button
                    className="goal-control delete"
                    title="Delete objective"
                    onClick={() => deleteGoal(goal.id)}
                  >
                    ×
                  </button>
                </div>

                <div className="goal-top">
                  <span className="goal-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="goal-tag">
                    <EditableText
                      value={goal.tag}
                      onChange={(value) =>
                        updateGoal(goal.id, "tag", value)
                      }
                    />
                  </span>
                </div>

                <div className="goal-content">
                  <EditableText
                    as="h3"
                    value={goal.title}
                    onChange={(value) =>
                      updateGoal(goal.id, "title", value)
                    }
                  />

                  <EditableText
                    as="p"
                    value={goal.description}
                    onChange={(value) =>
                      updateGoal(
                        goal.id,
                        "description",
                        value
                      )
                    }
                    multiline
                  />
                </div>

                <div className="goal-bottom">
                  <span>SKYLINE RACING</span>
                  <span className="goal-arrow">↗</span>
                </div>
              </article>
            ))}
          </div>

          {content.goals.length === 0 && (
            <p className="empty">
              Our objectives will be announced soon.
            </p>
          )}
        </section>

        <section className="closing-section">
          <div>
            <span className="section-label">
              <EditableText
                value={content.closingLabel}
                onChange={(value) =>
                  updateField("closingLabel", value)
                }
              />
            </span>

            <h2>
              <EditableText
                value={content.closingTitle1}
                onChange={(value) =>
                  updateField("closingTitle1", value)
                }
              />
              <br />
              <EditableText
                className="closing-green"
                value={content.closingTitle2}
                onChange={(value) =>
                  updateField("closingTitle2", value)
                }
              />
            </h2>
          </div>

          <Link href="/cars" className="explore-button">
            EXPLORE OUR CARS
            <span>↗</span>
          </Link>
        </section>
      </div>

      {showAddPopup && (
        <div
          className="popup-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAddPopup(false);
            }
          }}
        >
          <div
            className="popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="objective-popup-title"
          >
            <div className="popup-header">
              <div>
                <div className="popup-eyebrow">
                  SKYLINE RACING / OBJECTIVES
                </div>

                <h2 id="objective-popup-title">
                  Add Objective
                </h2>
              </div>

              <button
                className="popup-close"
                onClick={() => setShowAddPopup(false)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                addGoal();
              }}
            >
              <div className="popup-field">
                <label htmlFor="new-goal-title">
                  OBJECTIVE TITLE
                </label>

                <input
                  id="new-goal-title"
                  value={newTitle}
                  onChange={(event) =>
                    setNewTitle(event.target.value)
                  }
                  placeholder="e.g. Engineering Excellence"
                  maxLength={100}
                  required
                  autoFocus
                />
              </div>

              <div className="popup-field">
                <label htmlFor="new-goal-description">
                  DESCRIPTION
                </label>

                <textarea
                  id="new-goal-description"
                  value={newDescription}
                  onChange={(event) =>
                    setNewDescription(event.target.value)
                  }
                  placeholder="Describe this objective..."
                  maxLength={1000}
                  required
                />
              </div>

              <div className="popup-field">
                <label htmlFor="new-goal-tag">
                  CATEGORY TAG
                </label>

                <input
                  id="new-goal-tag"
                  value={newTag}
                  onChange={(event) =>
                    setNewTag(event.target.value)
                  }
                  placeholder="e.g. ENGINEERING"
                  maxLength={30}
                  required
                />
              </div>

              <div className="popup-actions">
                <button
                  type="button"
                  className="popup-cancel"
                  onClick={() => setShowAddPopup(false)}
                >
                  CANCEL
                </button>

                <button
                  type="submit"
                  className="popup-submit"
                >
                  + CREATE OBJECTIVE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}