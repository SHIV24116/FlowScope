import { useEffect } from "react";
import { Undo2, Redo2 } from "lucide-react";
import { useWorkflowStore } from "@/store/workflow-store";

export default function EditControls() {
  const { past, future, undo, redo, isRunning, historyOpen } = useWorkflowStore();
  const locked = isRunning || historyOpen;

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        !(event.ctrlKey || event.metaKey)
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest("input,textarea,select,[contenteditable],[role=textbox],dialog")
      )
        return;
      const key = event.key.toLowerCase();
      if (key !== "z" && !(key === "y" && !event.shiftKey)) return;
      const state = useWorkflowStore.getState();
      if (state.isRunning || state.historyOpen) return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) state.redo();
      else state.undo();
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  return (
    <div role="group" aria-label="Edit history" className="edit-controls flex items-center gap-1">
      <button
        type="button"
        aria-label="Undo"
        aria-keyshortcuts="Control+Z Meta+Z"
        title="Undo (Ctrl+Z)"
        className="toolbar-action"
        disabled={locked || !past.length}
        onClick={undo}
      >
        <Undo2 size={16} />
      </button>
      <button
        type="button"
        aria-label="Redo"
        aria-keyshortcuts="Control+Y Control+Shift+Z Meta+Shift+Z"
        title="Redo (Ctrl+Y or Ctrl+Shift+Z)"
        className="toolbar-action"
        disabled={locked || !future.length}
        onClick={redo}
      >
        <Redo2 size={16} />
      </button>
    </div>
  );
}
