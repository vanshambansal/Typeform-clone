"use client";

import Link from "next/link";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Brand } from "./brand";
import { AppearanceToggle } from "./appearance-toggle";

export function FormHeader({
  id,
  title,
  active,
  children,
  onNavigate,
  onRename,
}: {
  id: string;
  title: string;
  active: "edit" | "share" | "results";
  children?: React.ReactNode;
  onNavigate?: (href: string) => void;
  onRename?: () => void;
}) {
  return (
    <header
      className="form-header"
      onClickCapture={(event) => {
        if (
          !onNavigate ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey ||
          event.button !== 0
        )
          return;
        const link = (event.target as HTMLElement).closest("a");
        const href = link?.getAttribute("href");
        if (href?.startsWith("/")) {
          event.preventDefault();
          onNavigate(href);
        }
      }}
    >
      <div className="form-breadcrumb">
        <Link href="/" aria-label="Back to workspace" className="icon-link">
          <ArrowLeft size={18} />
        </Link>
        <Brand compact />
        <span className="breadcrumb-divider">/</span>
        <button
          className="form-breadcrumb-title"
          onClick={onRename}
          disabled={!onRename}
        >
          {title || "Untitled form"}
        </button>
        <ChevronDown size={12} />
      </div>
      <nav className="form-nav" aria-label="Form navigation">
        {(
          [
            ["edit", "Content"],
            ["share", "Share"],
            ["results", "Results"],
          ] as const
        ).map(([route, label]) => (
          <Link
            key={route}
            href={`/forms/${id}/${route}`}
            className={cn("form-nav-link", active === route && "is-active")}
          >
            {label}
          </Link>
        ))}
        <button
          className="form-nav-placeholder"
          onClick={() => toast.info("Integrations are coming soon")}
        >
          Connect
        </button>
      </nav>
      <div className="form-header-actions">
        <AppearanceToggle />
        {children}
      </div>
    </header>
  );
}
