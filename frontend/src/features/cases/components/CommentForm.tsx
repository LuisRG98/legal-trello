
import { useState } from "react";
import { Send } from "lucide-react";

import { useCreateComment } from "../hooks/useComments";

interface CommentFormProps {
  caseId: string;
}

export default function CommentForm({
  caseId,
}: CommentFormProps) {
  const [content, setContent] = useState("");

  const createMutation = useCreateComment(caseId);

  const normalizedContent = content.trim();

  const canSubmit =
    normalizedContent.length > 0 &&
    normalizedContent.length <= 5000 &&
    !createMutation.isPending;

  function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!canSubmit) return;

    createMutation.mutate(
      { content: normalizedContent },
      {
        onSuccess: () => {
          setContent("");
        },
      }
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-slate-200 bg-white p-2.5"
    >
      <label
        htmlFor="new-comment"
        className="mb-1.5 block text-xs font-semibold text-slate-700"
      >
        Write a comment
      </label>

      <textarea
        id="new-comment"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="Share an update about this case..."
        rows={2}
        maxLength={5000}
        disabled={createMutation.isPending}
        className="
          block w-full resize-y rounded-lg
          border border-slate-300 bg-white
          p-2.5 text-sm text-slate-700
          outline-none transition
          placeholder:text-slate-400
          focus:border-blue-500
          focus:ring-2 focus:ring-blue-100
          disabled:bg-slate-50
        "
      />

      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">
          {content.length}/5000
        </span>

        <button
          type="submit"
          disabled={!canSubmit}
          className="
            inline-flex min-h-9 items-center
            justify-center gap-2 rounded-lg
            bg-blue-600 px-3.5 py-2
            text-xs font-medium text-white
            shadow-sm transition
            hover:bg-blue-700
            focus:outline-none focus:ring-2
            focus:ring-blue-500 focus:ring-offset-2
            disabled:cursor-not-allowed
            disabled:opacity-50
          "
        >
          <Send size={14} />

          {createMutation.isPending
            ? "Publishing..."
            : "Publish comment"}
        </button>
      </div>

      {createMutation.isError && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          Could not publish your comment. Please try again.
        </p>
      )}
    </form>
  );
}
