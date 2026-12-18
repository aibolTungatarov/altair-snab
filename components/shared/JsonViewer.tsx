"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

type JsonViewerProps = {
  /** Любое JSON-значение (объект из jsonb-колонки, строка, null). */
  value: unknown;
  /** Заголовок над блоком, например «Запрос». */
  title?: string;
  /** Что показать, если значения нет. */
  emptyText?: string;
  /** Максимальная высота с прокруткой. */
  maxHeight?: number;
  className?: string;
};

const TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

function highlight(json: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of json.matchAll(TOKEN)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(json.slice(last, start));
    const [full, str, colon, literal, num] = match;
    if (str && colon) {
      nodes.push(
        <span key={index} className="text-[#0b4f9e]">
          {str}
        </span>,
        colon,
      );
    } else if (str) {
      nodes.push(
        <span key={index} className="text-[#15703a]">
          {str}
        </span>,
      );
    } else if (literal) {
      nodes.push(
        <span key={index} className="text-[#9a3412]">
          {literal}
        </span>,
      );
    } else if (num) {
      nodes.push(
        <span key={index} className="text-[#7c2d91]">
          {num}
        </span>,
      );
    } else {
      nodes.push(full);
    }
    last = start + full.length;
    index += 1;
  }
  if (last < json.length) nodes.push(json.slice(last));
  return nodes;
}

function stringify(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "string") {
    try {
      return JSON.stringify(JSON.parse(value), null, 2);
    } catch {
      return value;
    }
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

/** Просмотр JSON с подсветкой и кнопкой копирования — для журнала обмена. */
export function JsonViewer({ value, title, emptyText = "Нет данных", maxHeight = 360, className }: JsonViewerProps) {
  const [copied, setCopied] = useState(false);
  const text = stringify(value);

  async function copy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <div className="flex items-center justify-between gap-2 border-b bg-muted/60 px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">{title ?? "JSON"}</span>
        <button
          type="button"
          onClick={copy}
          disabled={!text}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-background hover:text-foreground disabled:opacity-40"
        >
          {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
          {copied ? "Скопировано" : "Копировать"}
        </button>
      </div>
      {text ? (
        <pre
          className="overflow-auto p-3 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap text-foreground"
          style={{ maxHeight }}
        >
          <code>{highlight(text)}</code>
        </pre>
      ) : (
        <p className="p-3 text-sm text-muted-foreground">{emptyText}</p>
      )}
    </div>
  );
}
