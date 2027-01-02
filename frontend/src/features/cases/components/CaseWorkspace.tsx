import { useState } from "react";

import {
  Activity,
  ClipboardList,
  FileText,
  MessageSquare,
  Trash2,
} from "lucide-react";

import { useCaseDocuments } from "../hooks/useCases";

import type {
  CaseListItem,
  UserRole,
} from "../types/case.types";

import CommentSection from "./CommentSection";
import IntakeForm from "./IntakeForm";
import ActivityTimeline from "./ActivityTimeline";
import { AssigneePicker } from "./AssigneePicker";
import CaseLocationSelect from "./CaseLocationSelect";

// Kept local (same convention as CaseTable/DocumentViewer) so this file only
// exports a component for react-refresh.
const caseStatusLabels: Record<CaseListItem["status_code"], string> = {
  SIGNED: "Signed",
  DROPPED: "Dropped",
  NOT_INTERESTED: "Not Interested",
  OK_TO_CALL: "Ok to Call",
  WRONG_NUMBERS: "Wrong Numbers",
  PARKED_CAR_1_VEHICLE: "Parked Car/ 1 Vehicle",
  BRAND_NEW_CAR: "Brand New Car",
  HIT_AND_RUN: "Hit & Run",
  TOO_OLD: "Too Old",
  NO_INSURANCE: "No Insurance",
};

const roleLabels: Record<UserRole, string> = {
  SALES: "Sales",
  MANAGER: "Manager",
  ADMIN: "Admin",
};

type WorkspacePanel = "comments" | "intake" | "activity";

interface CaseWorkspaceProps {
  caseItem: CaseListItem;
  currentUserId: string;
  currentUserRole: UserRole;
  canManageAssignments: boolean;
  canChangeLocation: boolean;
  canDeleteCases: boolean;
  isDeleting: boolean;
  onDeleteCase: (caseId: string, caseNumber: string) => void;
  onOpenDocuments: (documentId: string) => void;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(new Date(value));
}

export default function CaseWorkspace({
  caseItem,
  currentUserId,
  currentUserRole,
  canManageAssignments,
  canChangeLocation,
  canDeleteCases,
  isDeleting,
  onDeleteCase,
  onOpenDocuments,
}: CaseWorkspaceProps) {
  const [activePanel, setActivePanel] =
    useState<WorkspacePanel>("comments");

  // Same permission rule as DocumentViewer's intake panel.
  const canManageIntake =
    currentUserRole === "MANAGER" ||
    currentUserRole === "ADMIN";

  const {
    data: documents,
    isLoading,
    isError,
  } = useCaseDocuments(caseItem.id);

  return (
    <section
      className="ops-detail mc-fade-in"
      aria-label={`Case detail for ${caseItem.case_number}`}
    >
      {/* HEADER */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--mc-text)]">
            {caseItem.case_number}
          </h2>

          <p className="mt-1 text-sm text-[var(--mc-muted)]">
            {caseItem.location ?? "No location"} ·{" "}
            {caseStatusLabels[caseItem.status_code]} ·{" "}
            {caseItem.visible_to_all_sales
              ? "visible to all sales"
              : caseItem.assigned_to
                ? `assigned to ${caseItem.assigned_to.full_name}`
                : "unassigned"}{" "}
            · created {formatDate(caseItem.created_at)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canChangeLocation && (
            <CaseLocationSelect caseItem={caseItem} />
          )}

          {canManageAssignments ? (
            <AssigneePicker caseItem={caseItem} />
          ) : caseItem.visible_to_all_sales ? (
            <span className="rounded-full bg-[var(--mc-active)] px-2.5 py-1 text-xs font-semibold text-[var(--mc-accent)]">
              ALL SALES
            </span>
          ) : (
            <span className="text-xs text-[var(--mc-muted)]">
              {caseItem.assigned_to
                ? `${caseItem.assigned_to.full_name} · ${
                    roleLabels[caseItem.assigned_to.role] ??
                    caseItem.assigned_to.role
                  }`
                : "Unassigned"}
            </span>
          )}

          {canDeleteCases && (
            <button
              type="button"
              onClick={() =>
                onDeleteCase(
                  caseItem.id,
                  caseItem.case_number,
                )
              }
              disabled={isDeleting}
              aria-label={`Delete case ${caseItem.case_number}`}
              title="Delete case"
              className="rounded-lg p-2 text-[var(--mc-muted)] transition hover:bg-[var(--mc-action)]/10 hover:text-[var(--mc-action)] disabled:opacity-50"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </header>

      {/* DOCUMENTS */}
      <div className="mt-5">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mc-muted)]">
          Documents · {documents?.length ?? 0}
        </h3>

        <ul className="ops-doc-rows mt-2">
          {isLoading && (
            <li>
              <div className="mc-skeleton h-14 w-full rounded-lg" />
            </li>
          )}

          {isError && (
            <li>
              <p className="text-sm text-[var(--mc-action)]">
                Could not load documents.
              </p>
            </li>
          )}

          {!isLoading && !isError && documents?.length === 0 && (
            <li>
              <p className="text-sm text-[var(--mc-muted)]">
                No documents available for this case yet.
              </p>
            </li>
          )}

          {documents?.map((document) => (
            <li key={document.id} className="ops-doc-row">
              <FileText
                size={16}
                className="shrink-0 text-[var(--mc-muted)]"
              />

              <span className="ops-doc-name">
                {document.original_filename}
              </span>

              <span className="ops-doc-meta">
                {(document.file_size / 1024).toFixed(0)} KB ·
                uploaded{" "}
                {new Intl.DateTimeFormat("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(document.uploaded_at))}
              </span>

              <button
                type="button"
                className="ops-btn ml-auto"
                aria-haspopup="dialog"
                onClick={() => onOpenDocuments(document.id)}
              >
                Review
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* SECONDARY PANELS */}
      <div className="mt-5">
        <div
          className="ops-seg inline-flex"
          role="group"
          aria-label="Case panels"
        >
          <button
            type="button"
            aria-pressed={activePanel === "comments"}
            onClick={() => setActivePanel("comments")}
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare size={14} />
              Comments
            </span>
          </button>

          {canManageIntake && (
            <button
              type="button"
              aria-pressed={activePanel === "intake"}
              onClick={() => setActivePanel("intake")}
            >
              <span className="inline-flex items-center gap-1.5">
                <ClipboardList size={14} />
                Intake
              </span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={activePanel === "activity"}
            onClick={() => setActivePanel("activity")}
          >
            <span className="inline-flex items-center gap-1.5">
              <Activity size={14} />
              Activity
            </span>
          </button>
        </div>

        <div className="ops-panels mt-3 rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel-2)]">
          {/* The comment section stays mounted while other panels or
              overlays (document viewer, upload drawer) are shown, so its
              composer draft and live mutation results survive. Keyed by
              case ID so drafts never mix across cases. */}
          <div
            className={`h-full min-h-0 ${
              activePanel === "comments" ? "" : "hidden"
            }`}
          >
            <CommentSection
              key={caseItem.id}
              caseId={caseItem.id}
              currentUserId={currentUserId}
              currentUserRole={currentUserRole}
            />
          </div>

          {activePanel === "intake" && canManageIntake && (
            <div className="h-full min-h-0 overflow-hidden">
              <IntakeForm
                caseId={caseItem.id}
                caseNumber={caseItem.case_number}
                pdfName={
                  documents?.reduce((latest, document) =>
                    !latest || new Date(document.uploaded_at) > new Date(latest.uploaded_at)
                      ? document
                      : latest,
                  )?.original_filename
                }
              />
            </div>
          )}

          {activePanel === "activity" && (
            <div className="h-full min-h-0 overflow-hidden">
              <ActivityTimeline caseId={caseItem.id} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
