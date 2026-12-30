"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import GlobalStateStore from "../services/global-state-store";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog";

export interface Command {
  id: string;
  label: string;
  description?: string;
  action: () => void;
}

interface CommandPaletteProps {
  commands: Command[];
  placeholder?: string;
}

const commandStore = new GlobalStateStore();

const normalize = (value: string): string => value.trim().toLowerCase().replace(/\s+/g, " ");

function orderedMatch(needle: string, text: string): boolean {
  let cursor = 0;
  for (const char of needle) {
    const next = text.indexOf(char, cursor);
    if (next < 0) return false;
    cursor = next + 1;
  }
  return true;
}

function matchRank(query: string, command: Command): number {
  if (!query) return 0;
  const label = normalize(command.label);
  const description = normalize(command.description ?? "");
  if (label.includes(query)) return 0;
  if (description.includes(query)) return 1;
  if (orderedMatch(query, label)) return 2;
  if (orderedMatch(query, `${label} ${description}`)) return 3;
  return Infinity;
}

const CommandPalette: React.FC<CommandPaletteProps> = ({ commands, placeholder = "Type a command or search..." }) => {
  const [isOpen, setIsOpen] = useState<boolean>(commandStore.selectCommandPaletteOpen());
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const activeRef = useRef<HTMLLIElement>(null);
  const listId = useId();

  useEffect(() => {
    return commandStore.subscribe((state) => {
      setIsOpen(state.commandPalette.isOpen);
      if (!state.commandPalette.isOpen) {
        setQuery("");
        setActiveIndex(0);
      }
    });
  }, []);

  const closePalette = () => commandStore.dispatch({ type: "COMMAND_PALETTE_CLOSE" });

  const filteredCommands = useMemo(() => {
    const needle = normalize(query);
    return commands.map((command, index) => ({ command, index, rank: matchRank(needle, command) }))
      .filter(({ rank }) => Number.isFinite(rank))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .map(({ command }) => command);
  }, [commands, query]);

  const selectedIndex = Math.min(activeIndex, Math.max(0, filteredCommands.length - 1));
  const active = filteredCommands[selectedIndex];
  const optionId = (id: string) => `${listId}-${id}`;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.isComposing || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k") return;
      e.preventDefault();
      commandStore.dispatch({
        type: commandStore.selectCommandPaletteOpen() ? "COMMAND_PALETTE_CLOSE" : "COMMAND_PALETTE_OPEN",
      });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) activeRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isOpen, active?.id]);

  const execute = (command: Command) => {
    closePalette();
    command.action();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (filteredCommands.length) {
        setActiveIndex(Math.min(Math.max(selectedIndex + (e.key === "ArrowDown" ? 1 : -1), 0), filteredCommands.length - 1));
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active) execute(active);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) closePalette();
    }}>
      <DialogContent
        showCloseButton={false}
        aria-modal="true"
        className="command-palette top-[max(1rem,8dvh)] flex max-h-[82dvh] w-[calc(100%-2rem)] translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl border-border bg-[var(--sc-bg-surface)] p-0 shadow-2xl sm:max-w-[560px] data-[state=open]:animate-none data-[state=closed]:animate-none motion-reduce:transition-none"
        data-testid="command-palette"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          inputRef.current?.focus();
        }}
        onCloseAutoFocus={(event) => {
          const opener = openerRef.current;
          openerRef.current = null;
          if (opener?.isConnected) {
            event.preventDefault();
            opener.focus({ preventScroll: true });
          }
        }}
      >
        <div className="flex items-center justify-between gap-3 px-4 pt-3 sm:px-5">
          <DialogTitle className="text-sm font-semibold text-foreground">Command palette</DialogTitle>
          <DialogClose asChild>
            <Button type="button" variant="ghost" className="min-h-11 min-w-11 gap-1.5 text-muted-foreground" aria-label="Close command palette">
              <X aria-hidden="true" /> Close
            </Button>
          </DialogClose>
        </div>
        <DialogDescription className="sr-only">Search games, pages and tools. Use arrow keys to select a result, Enter to open it, or Escape to close.</DialogDescription>
        <div className="mx-4 my-2 flex min-w-0 items-center gap-2 rounded-lg border border-border bg-background/60 px-3 focus-within:border-primary/70 sm:mx-5">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            className="command-palette-input min-h-12 min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            role="combobox"
            aria-label="Search commands"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={active ? optionId(active.id) : undefined}
            data-testid="command-palette-input"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto border-t border-border">
          <ul id={listId} className="command-palette-list max-h-80 list-none py-2" role="listbox" aria-label="Commands">
            {filteredCommands.map((cmd, index) => {
              const isActive = index === selectedIndex;
              return (
                <li
                  key={cmd.id}
                  id={optionId(cmd.id)}
                  ref={isActive ? activeRef : undefined}
                  className={cn(
                    "command-palette-item flex min-h-11 cursor-pointer flex-col gap-0.5 border-l-3 px-4 py-3 transition-colors sm:px-5",
                    isActive
                      ? "active border-l-primary bg-primary/8"
                      : "border-l-transparent hover:border-l-primary hover:bg-primary/8",
                  )}
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => execute(cmd)}
                  data-testid={`command-palette-item-${cmd.id}`}
                >
                  <span className={cn("command-palette-item-label text-[0.95rem] font-bold", isActive ? "text-primary" : "text-foreground")}>
                    {cmd.label}
                  </span>
                  {cmd.description && (
                    <span className={cn("command-palette-item-desc text-xs leading-relaxed", isActive ? "text-foreground/80" : "text-muted-foreground")}>
                      {cmd.description}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          {!filteredCommands.length && (
            <p role="status" className="p-6 text-center text-sm text-muted-foreground" data-testid="command-palette-empty">
              No matching command. Try a game or page name.
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
          <span role="status">{filteredCommands.length} {filteredCommands.length === 1 ? "result" : "results"}</span>
          <span aria-hidden="true">↑ ↓ Select · Enter Open · Esc Close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export { commandStore };
export default CommandPalette;
