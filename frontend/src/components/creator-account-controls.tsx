"use client";

import { CircleHelp, Mic, Send, SunMoon } from "lucide-react";
import { toast } from "sonner";
import { useCreatorAppearance } from "./use-creator-appearance";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";

export function CreatorAccountControls() {
  const toggleAppearance = useCreatorAppearance();
  return (
    <>
      <button
        className="icon-button appearance-button"
        aria-label="Toggle dark mode"
        title="Switch light / dark appearance"
        onClick={toggleAppearance}
      >
        <SunMoon size={19} />
      </button>
      <span className="header-divider" aria-hidden="true" />
      <button
        className="plans-button"
        onClick={() =>
          toast.info("Plans and billing are not included in this demo")
        }
      >
        View plans
      </button>
      <a
        className="icon-link"
        aria-label="Help"
        title="Typeform Help Centre"
        href="https://help.typeform.com/"
        target="_blank"
        rel="noreferrer"
      >
        <CircleHelp size={20} />
      </a>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="account-avatar"
            aria-label="Account menu"
            title="Shared demo creator"
          >
            D
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled>Shared demo creator</DropdownMenuItem>
          <DropdownMenuItem onClick={toggleAppearance}>
            <SunMoon size={16} />
            Toggle dark mode
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

export function CreatorAssistantPlaceholder() {
  return (
    <button
      className="creator-assistant"
      title="AI assistance is coming soon"
      onClick={() => toast.info("AI assistance is coming soon")}
    >
      <Mic size={19} />
      <span>Ask Typeform AI</span>
      <span className="assistant-send" aria-hidden="true">
        <Send size={18} />
      </span>
    </button>
  );
}
