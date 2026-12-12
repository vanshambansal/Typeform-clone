"use client";
import {
  BarChart3,
  ChevronDown,
  CircleHelp,
  FileText,
  Folder,
  Grid2X2,
  Plus,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AppearanceToggle } from "@/components/appearance-toggle";

export function WorkspaceShell({
  search,
  total,
  onSearch,
  onCreate,
  children,
}: {
  search: string;
  total: number | string;
  onSearch: (value: string) => void;
  onCreate: () => void;
  children: React.ReactNode;
}) {
  const [showBanner, setShowBanner] = useState(true);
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
          <AppearanceToggle />
          <button onClick={() => toast.info("Integrations are coming soon")}>
            <Grid2X2 size={18} /> Integrations
          </button>
          <button onClick={() => toast.info("Brand kits are coming soon")}>
            <Folder size={18} /> Brand kit
          </button>
          <button
            aria-label="Help"
            onClick={() =>
              window.open(
                "https://help.typeform.com/",
                "_blank",
                "noopener,noreferrer",
              )
            }
          >
            <CircleHelp size={20} />
          </button>
          <span className="account-avatar">D</span>
        </div>
      </header>
      {showBanner && (
        <div className="workspace-banner">
          <span className="banner-symbol">
            <Sparkles size={19} />
          </span>
          <p>
            Your next great conversation starts with{" "}
            <strong>a great question.</strong>
          </p>
          <Button size="sm" onClick={() => onCreate()}>
            Create a form
          </Button>
          <button
            aria-label="Dismiss banner"
            className="icon-button"
            onClick={() => setShowBanner(false)}
          >
            <X size={18} />
          </button>
        </div>
      )}
      <nav className="workspace-nav" aria-label="Workspace navigation">
        <button className="is-active">
          <FileText size={18} /> Forms
        </button>
        {[
          ["Contacts", Users],
          ["Automations", Sparkles],
          ["Insights", BarChart3],
        ].map(([label, Icon]) => {
          const ItemIcon = Icon as typeof Users;
          return (
            <button
              key={label as string}
              onClick={() => toast.info(`${label} are coming soon`)}
            >
              <ItemIcon size={18} />
              {label as string}
            </button>
          );
        })}
        <span className="workspace-nav-note">
          A shared space for your ideas
        </span>
      </nav>
      <div className="workspace-body">
        <aside className="workspace-sidebar">
          <div className="sidebar-create">
            <Button onClick={() => onCreate()}>
              <Plus size={18} /> Create form
            </Button>
          </div>
          <label className="sidebar-search">
            <Search size={17} />
            <input
              aria-label="Search forms"
              placeholder="Search"
              value={search}
              onChange={(event) => {
                onSearch(event.target.value);
              }}
            />
          </label>
          <div className="workspace-folders">
            <div className="sidebar-label">
              <Folder size={17} />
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
            <button
              className="workspace-current"
              onClick={() => {
                onSearch("");
              }}
            >
              My workspace <span>{total}</span>
            </button>
          </div>
          <div className="sidebar-bottom">
            <span className="small-label">
              ONE QUESTION. ENDLESS POSSIBILITIES.
            </span>
            <p>Make something worth answering.</p>
            <span className="shared-workspace-note">
              Everyone uses this demo workspace.
            </span>
          </div>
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
