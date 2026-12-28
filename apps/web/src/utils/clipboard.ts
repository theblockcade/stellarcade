import { useState, useCallback, useRef, useEffect } from "react";

export interface ClipboardResult {
  success: boolean;
  error?: Error;
}

export type CopyFeedbackState = "idle" | "success" | "error";

export interface UseCopyFeedbackOptions {
  feedbackDurationMs?: number;
  onSuccess?: (text: string) => void;
  onError?: (error: Error) => void;
}

export interface UseCopyFeedbackReturn {
  state: CopyFeedbackState;
  copy: (text: string) => Promise<void>;
  reset: () => void;
}

export function useCopyFeedback(
  options: UseCopyFeedbackOptions = {}
): UseCopyFeedbackReturn {
  const { feedbackDurationMs = 2000, onSuccess, onError } = options;
  const [state, setState] = useState<CopyFeedbackState>("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const operationRef = useRef(0);
  const mountedRef = useRef(true);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    operationRef.current += 1;
    clearTimer();
    if (mountedRef.current) setState("idle");
  }, [clearTimer]);

  const copy = useCallback(
    async (text: string) => {
      if (!mountedRef.current) return;
      const operation = ++operationRef.current;
      const isCurrent = () =>
        mountedRef.current && operationRef.current === operation;
      clearTimer();
      setState("idle");

      const result = await copyToClipboard(text);
      if (!isCurrent()) return;

      if (result.success) {
        setState("success");
        onSuccess?.(text);
      } else {
        setState("error");
        onError?.(result.error ?? new Error("Copy failed"));
      }

      // A callback may synchronously reset feedback or start another copy.
      if (!isCurrent()) return;
      timerRef.current = setTimeout(() => {
        if (!isCurrent()) return;
        setState("idle");
        timerRef.current = null;
      }, feedbackDurationMs);
    },
    [clearTimer, feedbackDurationMs, onSuccess, onError]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      operationRef.current += 1;
      clearTimer();
    };
  }, [clearTimer]);

  return { state, copy, reset };
}

export async function copyToClipboard(text: string): Promise<ClipboardResult> {
  if (!text) {
    return { success: false, error: new Error("Cannot copy empty text") };
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { success: true };
    } catch {
      // fallback
    }
  }

  let textArea: HTMLTextAreaElement | null = null;
  let previousFocus: Element | null = null;
  try {
    previousFocus = document.activeElement;
    textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    textArea.style.pointerEvents = "none";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    const result = document.execCommand("copy");

    if (result) {
      return { success: true };
    }
    return { success: false, error: new Error("document.execCommand failed") };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err : new Error(String(err)),
    };
  } finally {
    textArea?.remove();
    if (previousFocus && previousFocus instanceof HTMLElement && previousFocus.isConnected) {
      // Restore keyboard focus without scrolling the user's view.
      try {
        previousFocus.focus({ preventScroll: true });
      } catch {
        // Focus restoration is best effort and must not hide the copy outcome.
      }
    }
  }
}
