import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { copyToClipboard, useCopyFeedback } from './clipboard';

describe('clipboard utility', () => {
  let originalClipboard: any;
  let originalExecCommand: any;

  beforeEach(() => {
    // Save original globals
    originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    originalExecCommand = document.execCommand;
  });

  afterEach(() => {
    // Restore original globals
    if (originalClipboard) {
      Object.defineProperty(navigator, 'clipboard', originalClipboard);
    } else {
      // @ts-expect-error - overriding for tests
      delete navigator.clipboard;
    }
    document.execCommand = originalExecCommand;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('fails gracefully when text is empty', async () => {
    const result = await copyToClipboard('');
    expect(result.success).toBe(false);
    expect(result.error?.message).toBe('Cannot copy empty text');
  });

  it('uses navigator.clipboard.writeText when available and successful', async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    const result = await copyToClipboard('test copy');
    expect(writeTextMock).toHaveBeenCalledWith('test copy');
    expect(result.success).toBe(true);
  });

  it('falls back to document.execCommand if navigator.clipboard fails', async () => {
    // navigator.clipboard fails
    const writeTextMock = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    // Mock document.execCommand for success
    const execCommandMock = vi.fn().mockReturnValue(true);
    document.execCommand = execCommandMock;

    const result = await copyToClipboard('test fallback');
    
    expect(writeTextMock).toHaveBeenCalledWith('test fallback');
    expect(execCommandMock).toHaveBeenCalledWith('copy');
    expect(result.success).toBe(true);
  });

  it('uses document.execCommand if navigator.clipboard is unavailable', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });

    const execCommandMock = vi.fn().mockReturnValue(true);
    document.execCommand = execCommandMock;

    const result = await copyToClipboard('no navigator');
    
    expect(execCommandMock).toHaveBeenCalledWith('copy');
    expect(result.success).toBe(true);
  });

  it('returns false if both APIs fail', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    });

    // Fail document.execCommand
    const execCommandMock = vi.fn().mockReturnValue(false);
    document.execCommand = execCommandMock;

    const result = await copyToClipboard('total failure');
    
    expect(result.success).toBe(false);
    expect(result.error?.message).toBe('document.execCommand failed');
  });

  it.each(['success', 'false', 'throw'] as const)(
    'cleans the fallback textarea and restores focus on %s',
    async (mode) => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: vi.fn().mockRejectedValue(new Error('Permission denied')) },
        configurable: true,
      });
      const before = document.querySelectorAll('textarea').length;
      const trigger = document.createElement('button');
      document.body.appendChild(trigger);
      trigger.focus();
      const execCommandMock = vi.fn(() => {
        expect(document.activeElement?.tagName).toBe('TEXTAREA');
        if (mode === 'throw') throw new Error('Fallback unavailable');
        return mode === 'success';
      });
      document.execCommand = execCommandMock;

      try {
        const result = await copyToClipboard('test fallback');
        expect(result.success).toBe(mode === 'success');
        expect(execCommandMock).toHaveBeenCalledWith('copy');
        expect(document.querySelectorAll('textarea')).toHaveLength(before);
        expect(document.activeElement).toBe(trigger);
        if (mode === 'throw') expect(result.error?.message).toBe('Fallback unavailable');
      } finally {
        trigger.remove();
        // A failing regression must not leak temporary elements into other cases.
        document.querySelectorAll('textarea').forEach((node) => {
          if (node.value === 'test fallback') node.remove();
        });
      }
    },
  );

  function deferredCopy() {
    let resolve!: () => void;
    const promise = new Promise<void>((done) => { resolve = done; });
    return { promise, resolve };
  }

  function mockClipboard(writeText: (text: string) => Promise<void>) {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
  }

  it('ignores an older copy that resolves after the newest feedback expires', async () => {
    vi.useFakeTimers();
    const older = deferredCopy();
    const newer = deferredCopy();
    mockClipboard(vi.fn()
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise));
    const onSuccess = vi.fn();
    const { result } = renderHook(() => useCopyFeedback({ onSuccess, feedbackDurationMs: 50 }));
    let first!: Promise<void>;
    let second!: Promise<void>;
    act(() => {
      first = result.current.copy('older');
      second = result.current.copy('newer');
    });
    await act(async () => { newer.resolve(); await second; });
    expect(result.current.state).toBe('success');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith('newer');
    act(() => { vi.advanceTimersByTime(50); });
    expect(result.current.state).toBe('idle');

    await act(async () => { older.resolve(); await first; });
    expect(result.current.state).toBe('idle');
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it.each(['reset', 'unmount'] as const)(
    'ignores pending completions after %s and schedules no timer',
    async (mode) => {
      vi.useFakeTimers();
      const pending = deferredCopy();
      mockClipboard(() => pending.promise);
      const onSuccess = vi.fn();
      const { result, unmount } = renderHook(() => useCopyFeedback({ onSuccess }));
      let completion!: Promise<void>;
      act(() => { completion = result.current.copy('pending'); });
      if (mode === 'reset') act(() => { result.current.reset(); });
      else unmount();
      await act(async () => { pending.resolve(); await completion; });
      if (mode === 'reset') expect(result.current.state).toBe('idle');
      expect(onSuccess).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it('does not schedule obsolete feedback when the success callback resets it', async () => {
    vi.useFakeTimers();
    mockClipboard(vi.fn().mockResolvedValue(undefined));
    const reset = vi.fn<() => void>();
    const { result } = renderHook(() => useCopyFeedback({ onSuccess: reset }));
    reset.mockImplementation(result.current.reset);
    await act(async () => { await result.current.copy('reset by callback'); });
    expect(result.current.state).toBe('idle');
    expect(vi.getTimerCount()).toBe(0);
  });
});
