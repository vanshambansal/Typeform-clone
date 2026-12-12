"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { CreatorAccountControls } from "./creator-account-controls";

export function FormHeader({
  id,
  title,
  active,
  children,
  onNavigate,
  onRename,
  onWorkflow,
}: {
  id: string;
  title: string;
  active: "edit" | "share" | "results";
  children?: React.ReactNode;
  onNavigate?: (href: string) => void;
  onRename?: () => void;
  onWorkflow?: () => void;
}) {
  const router = useRouter();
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
        <Link
          href="/"
          aria-label="Back to workspace"
          className="forms-home-link"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <rect x="2" y="4" width="20" height="16" rx="1" />
            <path d="M17 4v16M6 9h7M6 13h4" />
          </svg>
          <span>Forms</span>
        </Link>
        <ChevronRight size={16} className="breadcrumb-divider" />
        <button
          className="form-breadcrumb-title"
          onClick={onRename}
          disabled={!onRename}
        >
          {title || "Untitled form"}
        </button>
      </div>
      <nav className="form-nav" aria-label="Form navigation">
        <Link
          href={`/forms/${id}/edit`}
          className={cn("form-nav-link", active === "edit" && "is-active")}
        >
          Content
        </Link>
        <button
          className="form-nav-placeholder"
          onClick={() =>
            onWorkflow
              ? onWorkflow()
              : onNavigate
                ? onNavigate(`/forms/${id}/edit`)
                : router.push(`/forms/${id}/edit`)
          }
          title="Question logic"
        >
          Workflow
        </button>
        <button
          className="form-nav-placeholder"
          onClick={() => toast.info("Integrations are coming soon")}
        >
          Connect
        </button>
        {(
          [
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
      </nav>
      <div className="form-header-actions">
        {children}
        <CreatorAccountControls />
      </div>
    </header>
  );
}
