"use client";

// Client component: warns before leaving a page with unsaved edits. Needs the
// browser's beforeunload event and a document-level click listener.

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef } from "react";

const MESSAGE = "You have unsaved changes. Leave without saving?";

type Registry = {
  setDirty: (id: string, dirty: boolean) => void;
  /** true when it's fine to navigate (nothing dirty, or the user confirmed). */
  confirmDiscard: () => boolean;
};

const UnsavedContext = createContext<Registry | null>(null);

/**
 * Covers three exits: closing/reloading the tab (beforeunload), clicking an
 * in-app link (capture-phase click on <a>), and code that asks via
 * useConfirmDiscard() (e.g. switching workspace tabs). The browser back
 * button is not intercepted: the App Router has no navigation-blocking API.
 */
export function UnsavedChangesProvider({ children }: { children: React.ReactNode }) {
  const dirty = useRef(new Set<string>());

  const setDirty = useCallback((id: string, value: boolean) => {
    if (value) dirty.current.add(id);
    else dirty.current.delete(id);
  }, []);

  const confirmDiscard = useCallback(() => {
    if (dirty.current.size === 0) return true;
    if (!window.confirm(MESSAGE)) return false;
    dirty.current.clear();
    return true;
  }, []);

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (dirty.current.size === 0) return;
      event.preventDefault();
    }
    function onClick(event: MouseEvent) {
      if (dirty.current.size === 0 || event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement) || anchor.target === "_blank") return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      if (!confirmDiscard()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [confirmDiscard]);

  const value = useMemo(() => ({ setDirty, confirmDiscard }), [setDirty, confirmDiscard]);
  return <UnsavedContext.Provider value={value}>{children}</UnsavedContext.Provider>;
}

/** Marks this form as having unsaved changes while `dirty` is true. */
export function useUnsavedChanges(dirty: boolean) {
  const registry = useContext(UnsavedContext);
  const id = useId();
  useEffect(() => {
    registry?.setDirty(id, dirty);
    return () => registry?.setDirty(id, false);
  }, [registry, id, dirty]);
}

/** Returns a function that asks before discarding unsaved changes. */
export function useConfirmDiscard(): () => boolean {
  const registry = useContext(UnsavedContext);
  return registry?.confirmDiscard ?? (() => true);
}
