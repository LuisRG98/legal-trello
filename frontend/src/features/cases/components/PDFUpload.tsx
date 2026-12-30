import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import api from "../../../lib/api";

import { useUploadPDFs } from "../hooks/useCases";

import type { CaseLocation } from "../types/case.types";
import type { LocationOption } from "../../locations/types";

export default function PDFUpload() {
  const inputRef = useRef<HTMLInputElement>(null);
  const locationsQuery = useQuery({ queryKey: ["active-locations"], queryFn: async () => (await api.get<LocationOption[]>("/locations")).data });
  const locations = locationsQuery.data ?? [];

  const [files, setFiles] = useState<File[]>([]);
  const [location, setLocation] = useState<CaseLocation | "">("");

  const uploadMutation = useUploadPDFs();

  function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    setFiles(Array.from(event.target.files ?? []));
  }

  function handleUpload() {
    if (files.length === 0 || uploadMutation.isPending) {
      return;
    }

    uploadMutation.mutate(
      {
        files,
        location: location || null,
      },
      {
        onSuccess: () => {
          setFiles([]);
          setLocation("");

          if (inputRef.current) {
            inputRef.current.value = "";
          }
        },
      },
    );
  }

  return (
    <section className="rounded-xl border border-[var(--mc-line)] bg-[var(--mc-panel)] p-5">
      <div>
        <h2 className="font-semibold text-[var(--mc-text)]">
          Create cases from PDFs
        </h2>

        <p className="mt-1 text-sm text-[var(--mc-muted)]">
          Select one or more PDF documents. Each valid PDF
          creates a new case.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label
            htmlFor="pdf-location"
            className="mb-1 block text-sm font-medium text-[var(--mc-muted)]"
          >
            Case location
          </label>

          <select
            id="pdf-location"
            value={location}
            onChange={(event) =>
              setLocation(event.target.value as CaseLocation | "")
            }
            className="w-full rounded-lg border border-[var(--mc-line)] bg-[var(--mc-panel)] px-3 py-2 text-sm"
          >
            <option value="">No location</option>
            {locations.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
          </select>
        </div>

        <div>
          <label
            htmlFor="pdf-files"
            className="mb-1 block text-sm font-medium text-[var(--mc-muted)]"
          >
            PDF documents
          </label>

          <input
            ref={inputRef}
            id="pdf-files"
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={handleFileChange}
            className="block w-full text-sm text-[var(--mc-muted)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--mc-panel-2)] file:px-3 file:py-2 file:font-medium file:text-[var(--mc-muted)] hover:file:bg-[var(--mc-panel-2)]"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--mc-muted)]">
          {files.length} PDF file(s) selected
        </p>

        <button
          type="button"
          disabled={files.length === 0 || uploadMutation.isPending}
          onClick={handleUpload}
          className="rounded-lg bg-[var(--mc-action)] px-5 py-2.5 text-sm font-semibold text-[var(--mc-action-ink)] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {uploadMutation.isPending
            ? "Uploading..."
            : `Upload ${files.length || ""} PDF${files.length === 1 ? "" : "s"}`}
        </button>
      </div>

      {uploadMutation.isError && (
        <p role="alert" className="mt-3 text-sm text-[var(--mc-action)]">
          The upload request failed. Please try again.
        </p>
      )}

      {uploadMutation.data && (
        <div className="mt-4 rounded-lg bg-[var(--mc-panel-2)] p-4">
          <p className="font-medium text-[var(--mc-text)]">
            Upload results
          </p>

          <p className="mt-1 text-sm text-[var(--mc-accent)]">
            Successful: {uploadMutation.data.succeeded}
          </p>

          <p className="text-sm text-[var(--mc-action)]">
            Failed: {uploadMutation.data.failed}
          </p>

          <ul className="mt-3 space-y-2">
            {uploadMutation.data.results.map((result, index) => (
              <li
                key={`${result.filename}-${index}`}
                className="border-t border-[var(--mc-line)] pt-2 text-sm"
              >
                <p className="font-medium text-[var(--mc-muted)]">
                  {result.filename}
                </p>

                <p className={
                  result.success
                    ? "text-[var(--mc-accent)]"
                    : "text-[var(--mc-action)]"
                }>
                  {result.message}
                </p>

                {result.case_number && (
                  <p className="text-[var(--mc-muted)]">
                    Case: {result.case_number}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}