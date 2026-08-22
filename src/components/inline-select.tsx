"use client";

import { Badge } from "@/components/ui/badge";
import { useRef, useState } from "react";

export function InlineSelect<T extends string>({
  value,
  options,
  colorFor,
  labelFor,
  onChange,
}: {
  value: T;
  options: { value: T; label: string; color: string }[];
  colorFor: (v: T) => string;
  labelFor: (v: T) => string;
  onChange: (v: T) => void;
}) {
  const [editing, setEditing] = useState(false);
  const ref = useRef<HTMLSelectElement>(null);

  if (editing) {
    return (
      <select
        ref={ref}
        autoFocus
        defaultValue={value}
        onBlur={() => setEditing(false)}
        onChange={(e) => {
          onChange(e.target.value as T);
          setEditing(false);
        }}
        className="rounded-lg border border-accent-500 bg-surface px-2 py-1 text-xs outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  }

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        setEditing(true);
      }}
      className="cursor-pointer"
    >
      <Badge color={colorFor(value)}>{labelFor(value)}</Badge>
    </button>
  );
}
