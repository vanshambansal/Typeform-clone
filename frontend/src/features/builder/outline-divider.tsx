"use client";

import { useRef } from "react";

export function OutlineDivider({
  value,
  onChange,
}: {
  value: number;
  onChange: (value: number) => void;
}) {
  const start = useRef({ y: 0, value });
  const update = (next: number) => onChange(Math.max(35, Math.min(80, next)));
  return (
    <button
      type="button"
      role="separator"
      aria-label="Resize pages and endings panels"
      aria-orientation="horizontal"
      aria-valuemin={35}
      aria-valuemax={80}
      aria-valuenow={Math.round(value)}
      className="outline-divider"
      onPointerDown={(event) => {
        start.current = { y: event.clientY, value };
        event.currentTarget.setPointerCapture(event.pointerId);
        event.preventDefault();
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const height =
          event.currentTarget.parentElement!.getBoundingClientRect().height;
        update(
          start.current.value +
            ((event.clientY - start.current.y) / height) * 100,
        );
      }}
      onPointerUp={(event) =>
        event.currentTarget.releasePointerCapture(event.pointerId)
      }
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
          event.preventDefault();
          update(value + (event.key === "ArrowUp" ? -5 : 5));
        }
      }}
    >
      <span />
    </button>
  );
}
