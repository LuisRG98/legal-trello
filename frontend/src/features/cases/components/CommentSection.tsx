
import { useMemo } from "react";

import CommentForm from "./CommentForm";
import CommentItem from "./CommentItem";
import { useComments } from "../hooks/useComments";

type UserRole = "SALES" | "MANAGER" | "ADMIN";

interface CommentSectionProps {
  caseId: string;
  currentUserId: string;
  currentUserRole: UserRole;
}

export default function CommentSection({
  caseId,
  currentUserId,
  currentUserRole,
}: CommentSectionProps) {
  const {
    data: comments,
    isLoading,
    isError,
    error,
  } = useComments(caseId);

  // Newest comments first.
  const sortedComments = useMemo(() => {
    return [...(comments ?? [])].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();

      return dateB - dateA;
    });
  }, [comments]);

  return (
    <section className="flex h-full min-h-0 flex-col bg-slate-50">

      {/* COMPACT HEADER */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-800">
            Case comments
          </h3>

          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
            {sortedComments.length}
          </span>
        </div>

        <p className="mt-0.5 text-xs text-slate-500">
          Newest comments appear first.
        </p>
      </div>

      {/* COMMENTS LIST */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">
        {isLoading && (
          <div className="flex justify-center py-6">
            <p className="text-sm text-slate-500">
              Loading comments...
            </p>
          </div>
        )}

        {isError && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-medium text-red-700">
              Could not load comments.
            </p>

            <p className="mt-1 text-xs text-red-600">
              {error instanceof Error
                ? error.message
                : "An unexpected error occurred."}
            </p>
          </div>
        )}

        {!isLoading &&
          !isError &&
          sortedComments.length === 0 && (
            <div className="rounded-lg border border-dashed border-slate-300 bg-white p-5 text-center">
              <p className="text-sm font-medium text-slate-600">
                No comments yet
              </p>

              <p className="mt-1 text-xs text-slate-400">
                Be the first person to add a comment.
              </p>
            </div>
          )}

        {!isLoading && !isError && sortedComments.length > 0 && (
          <div className="space-y-2">
            {sortedComments.map((comment) => (
              <CommentItem
                key={comment.id}
                caseId={caseId}
                comment={comment}
                currentUserId={currentUserId}
                currentUserRole={currentUserRole}
              />
            ))}
          </div>
        )}
      </div>

      {/* FIXED COMMENT FORM */}
      <div className="shrink-0 border-t border-slate-200 bg-white p-2">
        <CommentForm caseId={caseId} />
      </div>
    </section>
  );
}
