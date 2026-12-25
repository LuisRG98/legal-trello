import { useEffect, useRef } from "react";

import PDFUpload from "./PDFUpload";

interface CaseUploadDrawerProps {
  open: boolean;
  onRequestClose: () => void;
}

/**
 * Bottom upload drawer rendered with a native <dialog> element, so
 * showModal() provides the focus trap, inert background and Escape
 * handling, and focus returns to the opener on close.
 *
 * The drawer (and the PDFUpload form inside it) stays mounted even while
 * closed, so a live upload mutation and its real results/errors are never
 * cleared just because the drawer was dismissed. Closing only hides the
 * dialog; it never resets the form state.
 */
export default function CaseUploadDrawer({
  open,
  onRequestClose,
}: CaseUploadDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      previouslyFocusedRef.current =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Escape reaches the dialog as a cancel event; route it through the
  // parent state so a single code path owns the open/close lifecycle.
  function handleCancel(
    event: React.SyntheticEvent<HTMLDialogElement>,
  ) {
    event.preventDefault();

    onRequestClose();
  }

  function handleClose() {
    // Return focus to the element that opened the drawer.
    previouslyFocusedRef.current?.focus();
    previouslyFocusedRef.current = null;

    // Native dismissal paths (Escape without preventDefault, or a direct
    // dialog.close()) still need to sync the parent state.
    onRequestClose();
  }

  function handleDialogClick(
    event: React.MouseEvent<HTMLDialogElement>,
  ) {
    // Clicks on the dialog surface outside the panel act as the scrim.
    if (event.target === dialogRef.current) {
      onRequestClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="ops-drawer-dialog"
      aria-labelledby="case-upload-drawer-title"
      onClick={handleDialogClick}
      onCancel={handleCancel}
      onClose={handleClose}
    >
      <div className="ops-drawer-panel mc-fade-in">
        <header className="ops-drawer-head">
          <div>
            <h2 id="case-upload-drawer-title">
              Upload PDFs
            </h2>

            <p>
              Create new cases from PDF files.
            </p>
          </div>

          <button
            type="button"
            className="ops-drawer-close"
            aria-label="Close the upload drawer"
            onClick={onRequestClose}
          >
            &times;
          </button>
        </header>

        <div className="ops-drawer-body">
          <PDFUpload />
        </div>
      </div>
    </dialog>
  );
}
