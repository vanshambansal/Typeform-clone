"use client";
import {
  BarChart3,
  ChevronDown,
  FileText,
  Folder,
  Grid2X2,
  Plus,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  CreatorAccountControls,
  CreatorAssistantPlaceholder,
} from "@/components/creator-account-controls";

export function WorkspaceShell({
  search,
  total,
  responseCount,
  onSearch,
  onCreate,
  children,
}: {
  search: string;
  total: number | string;
  responseCount: number;
  onSearch: (value: string) => void;
  onCreate: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="workspace-app">
      <header className="workspace-header">
        <div className="organization">
          <span className="organization-mark" />
          <span className="organization-avatar">D</span>
          <strong>Demo workspace</strong>
          <ChevronDown size={16} />
        </div>
        <div className="workspace-header-right">
          <button
            className="workspace-service-link"
            onClick={() => toast.info("Integrations are coming soon")}
          >
            <Grid2X2 size={18} /> Integrations
          </button>
          <button
            className="workspace-service-link"
            onClick={() => toast.info("Brand kits are coming soon")}
          >
            <Folder size={18} /> Brand kit
          </button>
          <CreatorAccountControls />
        </div>
      </header>
      <nav className="workspace-nav" aria-label="Workspace navigation">
        <button className="is-active">
          <FileText size={18} /> Forms
        </button>
        {(
          [
            ["Contacts", Users],
            ["Automations", Sparkles],
            ["Insights", BarChart3],
            ["Pages", FileText],
            ["Research Flow", Search],
          ] as const
        ).map(([label, Icon]) => (
          <button
            key={label}
            onClick={() => toast.info(`${label} are coming soon`)}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
      </nav>
      <div className="workspace-body">
        <aside className="workspace-sidebar">
          <div className="sidebar-create">
            <Button onClick={onCreate}>
              <Plus size={18} /> Create form
            </Button>
          </div>
          <label className="sidebar-search">
            <Search size={18} />
            <input
              aria-label="Search forms"
              placeholder="Search"
              value={search}
              onChange={(event) => onSearch(event.target.value)}
            />
          </label>
          <div className="workspace-folders">
            <div className="sidebar-label">
              <Folder size={18} />
              <strong>Workspaces</strong>
              <button
                className="icon-button"
                aria-label="Add workspace"
                onClick={() =>
                  toast.info("Multiple workspaces are coming soon")
                }
              >
                <Plus size={17} />
              </button>
            </div>
            <div className="private-label">
              Shared demo <ChevronDown size={13} />
            </div>
            <button className="workspace-current" onClick={() => onSearch("")}>
              My workspace <span>{total}</span>
            </button>
          </div>
          <div className="sidebar-bottom">
            <span>Responses collected</span>
            <div className="response-usage-track" aria-hidden="true">
              <i />
            </div>
            <strong>{responseCount}</strong>
            <small>Shared demo workspace</small>
          </div>
          <CreatorAssistantPlaceholder />
        </aside>
        <main className="workspace-content">
          <label className="mobile-workspace-search">
            <Search size={17} />
            <input
              aria-label="Search forms"
              placeholder="Search forms"
              value={search}
              onChange={(event) => onSearch(event.target.value)}
            />
          </label>
          {children}
        </main>
      </div>
    </div>
  );
}
