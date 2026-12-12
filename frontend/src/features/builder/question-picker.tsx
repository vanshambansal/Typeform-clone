"use client";

import { Search, Sparkles } from "lucide-react";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TypeIcon } from "@/components/questions/type-icon";
import { typeDetails, type QuestionType } from "@/lib/forms";

const groups: { label: string; types: QuestionType[] }[] = [
  { label: "Contact info", types: ["email"] },
  { label: "Choice", types: ["multiple_choice", "dropdown", "yes_no"] },
  { label: "Rating & ranking", types: ["rating"] },
  { label: "Text", types: ["short_text", "long_text"] },
  { label: "Other", types: ["number"] },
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
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="question-picker">
        <DialogHeader>
          <DialogTitle>Add form elements</DialogTitle>
          <DialogDescription>
            Choose the right question to start a conversation.
          </DialogDescription>
        </DialogHeader>
        <div className="picker-body">
          <aside>
            <label className="picker-search">
              <Search size={18} />
              <input
                aria-label="Search question types"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search form elements"
              />
            </label>
            <div className="picker-note">
              <Sparkles size={20} />
              <strong>Make it feel human.</strong>
              <p>Mix question types to keep your conversation flowing.</p>
            </div>
          </aside>
          <div className="picker-groups">
            {groups.map((group) => {
              const types = group.types.filter((type) =>
                typeDetails[type].label
                  .toLowerCase()
                  .includes(search.toLowerCase()),
              );
              return (
                types.length > 0 && (
                  <section key={group.label}>
                    <h3>{group.label}</h3>
                    {types.map((type) => (
                      <button
                        key={type}
                        onClick={() => {
                          onSelect(type);
                          onOpenChange(false);
                          setSearch("");
                        }}
                      >
                        <TypeIcon type={type} />
                        <span>{typeDetails[type].label}</span>
                      </button>
                    ))}
                  </section>
                )
              );
            })}
            {!search && (
              <section className="picker-coming">
                <h3>More possibilities</h3>
                <span>
                  File upload <small>Coming soon</small>
                </span>
                <span>
                  Payment <small>Coming soon</small>
                </span>
              </section>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
