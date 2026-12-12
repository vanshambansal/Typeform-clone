"use client";

import {
  Search,
  UserRound,
  Phone,
  MapPin,
  Link,
  Image,
  Scale,
  SquareCheck,
  Gauge,
  ChartNoAxesColumn,
  ListOrdered,
  Table,
  Video,
  Sparkles,
  MessageCircle,
  Calendar,
  Signature,
  CreditCard,
  CalendarPlus,
  PanelLeft,
  Send,
  Quote,
  Rows2,
  ExternalLink,
  LayoutGrid,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TypeIcon } from "@/components/questions/type-icon";
import { typeDetails, type QuestionType } from "@/lib/forms";

type PickerItem = { type: QuestionType } | { label: string; icon: LucideIcon };
const groups: { label: string; color: string; items: PickerItem[] }[] = [
  {
    label: "Contact info",
    color: "#f5cbd9",
    items: [
      { label: "Contact Info", icon: UserRound },
      { type: "email" },
      { label: "Phone Number", icon: Phone },
      { label: "Address", icon: MapPin },
      { label: "Website", icon: Link },
    ],
  },
  {
    label: "Choice",
    color: "#ddd3f8",
    items: [
      { type: "multiple_choice" },
      { type: "dropdown" },
      { label: "Picture Choice", icon: Image },
      { type: "yes_no" },
      { label: "Legal", icon: Scale },
      { label: "Checkbox", icon: SquareCheck },
    ],
  },
  {
    label: "Rating & ranking",
    color: "#c5e6b5",
    items: [
      { label: "Net Promoter Score®", icon: Gauge },
      { label: "Opinion Scale", icon: ChartNoAxesColumn },
      { type: "rating" },
      { label: "Ranking", icon: ListOrdered },
      { label: "Matrix", icon: Table },
    ],
  },
  {
    label: "Text & Video",
    color: "#c4def8",
    items: [
      { type: "long_text" },
      { type: "short_text" },
      { label: "Video and Audio", icon: Video },
      { label: "Clarify with AI", icon: Sparkles },
      { label: "FAQ with AI", icon: MessageCircle },
    ],
  },
  {
    label: "Other",
    color: "#ffe19c",
    items: [
      { type: "number" },
      { label: "Date", icon: Calendar },
      { label: "Signature", icon: Signature },
      { label: "Payment", icon: CreditCard },
      { type: "file_upload" },
      { label: "Scheduler", icon: CalendarPlus },
    ],
  },
  {
    label: "Form structure",
    color: "#dedbdf",
    items: [
      { label: "Welcome Screen", icon: PanelLeft },
      { label: "Partial Submit Point", icon: Send },
      { label: "Statement", icon: Quote },
      { label: "Question Group", icon: Rows2 },
      { label: "End Screen", icon: PanelLeft },
      { label: "Redirect to URL", icon: ExternalLink },
    ],
  },
];

export function QuestionPicker({
  open,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (type: QuestionType) => void;
}) {
  const [search, setSearch] = useState("");
  const matches = (item: PickerItem) =>
    ("type" in item ? typeDetails[item.type].label : item.label)
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) setSearch("");
  };
  function itemButton(item: PickerItem, color: string, recommended = false) {
    const supported = "type" in item;
    const label = supported ? typeDetails[item.type].label : item.label;
    const Icon = supported ? null : item.icon;
    return (
      <button
        key={label}
        aria-label={`${label}${recommended ? " (recommended)" : ""}${supported ? "" : " (coming soon)"}`}
        title={supported ? label : `${label} — Coming soon`}
        onClick={() => {
          if (supported) {
            onSelect(item.type);
            close(false);
          } else toast.info(`${label} is coming soon`);
        }}
      >
        {supported ? (
          <TypeIcon type={item.type} />
        ) : (
          Icon && (
            <span className="type-icon" style={{ background: color }}>
              <Icon size={17} strokeWidth={1.7} />
            </span>
          )
        )}
        <span>{label}</span>
        {!supported && (
          <span className="picker-unavailable" aria-hidden="true">
            ◇
          </span>
        )}
      </button>
    );
  }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="question-picker">
        <DialogHeader className="sr-only">
          <DialogTitle>Add content</DialogTitle>
          <DialogDescription>
            Choose a form element. Diamond markers indicate Coming Soon
            controls.
          </DialogDescription>
        </DialogHeader>
        <div className="picker-tabs">
          <button className="is-active">Add form elements</button>
          <button
            onClick={() => toast.info("Question importing is coming soon")}
          >
            Import questions
          </button>
          <button onClick={() => toast.info("AI form creation is coming soon")}>
            Create with AI
          </button>
        </div>
        <div className="picker-body creator-scroll">
          <aside>
            <label className="picker-search">
              <Search size={16} />
              <input
                aria-label="Search question types"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search form elements"
              />
            </label>
            {!search && (
              <>
                <section
                  className="picker-recommended"
                  aria-label="Recommended"
                >
                  <h3>Recommended</h3>
                  {itemButton(
                    { label: "Video and Audio", icon: Video },
                    "#c4def8",
                    true,
                  )}
                  {itemButton({ type: "short_text" }, "", true)}
                  {itemButton({ type: "multiple_choice" }, "", true)}
                </section>
                <section className="picker-apps" aria-label="Connect to apps">
                  <h3>Connect to apps</h3>
                  {["Hubspot", "Salesforce", "Browse all apps"].map((label) => (
                    <button
                      key={label}
                      title="Coming soon"
                      onClick={() =>
                        toast.info("App integrations are coming soon")
                      }
                    >
                      <LayoutGrid size={17} />
                      <span>{label}</span>
                    </button>
                  ))}
                </section>
              </>
            )}
          </aside>
          <div className="picker-groups">
            {groups.map((group) => {
              const items = group.items.filter(matches);
              return (
                items.length > 0 && (
                  <section key={group.label} aria-label={group.label}>
                    <h3
                      className={
                        group.label === "Form structure" ? "invisible" : ""
                      }
                    >
                      {group.label}
                    </h3>
                    {items.map((item) => itemButton(item, group.color))}
                  </section>
                )
              );
            })}
            {!groups.some((group) => group.items.some(matches)) && (
              <p>No matching form elements.</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
