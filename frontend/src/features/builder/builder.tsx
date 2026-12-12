"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  CloudOff,
  Play,
  Accessibility,
  History,
  Languages,
  Settings,
  Users,
  PanelRightClose,
  Rows2,
  LoaderCircle,
  Link as LinkIcon,
  Monitor,
  Palette,
  Plus,
  Smartphone,
} from "lucide-react";
import { useCallback, useReducer, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { EmptyState, ErrorState, LoadingState } from "@/components/brand";
import { FormHeader } from "@/components/form-header";
import { CreatorAssistantPlaceholder } from "@/components/creator-account-controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError, api } from "@/lib/api";
import {
  cloneQuestion,
  createQuestion,
  type DraftResponse,
  type FormDefinition,
  type Question,
  type QuestionType,
} from "@/lib/forms";
import { builderReducer } from "./builder-reducer";
import { FormPreview } from "./form-preview";
import { QuestionCanvas } from "./question-canvas";
import { QuestionList } from "./question-list";
import { QuestionPicker } from "./question-picker";
import { QuestionSettings } from "./question-settings";
import { OutlineDivider } from "./outline-divider";
import { PublicationHistory } from "./publication-history";
import { useAutosave } from "./use-autosave";
import { CustomizationDialog } from "./customization-dialog";

export function Builder({ id }: { id: string }) {
  const query = useQuery({
    // The editor gets a fresh snapshot on entry; its reducer owns mounted edits.
    queryKey: ["editor-draft", id],
    queryFn: () => api.draft(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 0,
    gcTime: 0,
  });
  if (query.isPending) return <LoadingState />;
  if (query.error)
    return (
      <ErrorState message={query.error.message} retry={() => query.refetch()} />
    );
  return (
    <BuilderEditor key={`${id}:${query.data.revision}`} initial={query.data} />
  );
}

function BuilderEditor({ initial }: { initial: DraftResponse }) {
  const router = useRouter();
  const client = useQueryClient();
  const id = initial.form.id;
  const [draft, dispatch] = useReducer(builderReducer, initial.draft);
  const [form, setForm] = useState(initial.form);
  const [selectedId, setSelectedId] = useState<string | null>(
    initial.draft.questions[0]?.id ?? null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [outlineSplit, setOutlineSplit] = useState(63);
  const [panel, setPanel] = useState<"design" | "ending" | "logic" | null>(
    null,
  );
  const [preview, setPreview] = useState<FormDefinition | null>(null);
  const [mobile, setMobile] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [invalidIds, setInvalidIds] = useState<Set<string>>(new Set());
  const [confirmation, setConfirmation] = useState<{
    title: string;
    message: string;
    run: () => void;
  } | null>(null);
  const saved = useCallback(
    (response: DraftResponse) => {
      setForm(response.form);
      client.setQueryData(["draft", id], response);
      client.invalidateQueries({ queryKey: ["forms"] });
    },
    [client, id],
  );
  const autosave = useAutosave(id, draft, initial, saved);
  const selected =
    draft.questions.find((question) => question.id === selectedId) ??
    draft.questions[0];
  const selectedIndex = selected ? draft.questions.indexOf(selected) : -1;

  function add(type: QuestionType) {
    const question = createQuestion(type);
    dispatch({ type: "add", question, after: selected?.id });
    setSelectedId(question.id);
  }
  function update(changes: Partial<Question>) {
    if (selected) dispatch({ type: "update", id: selected.id, changes });
    setInvalidIds(new Set());
  }
  function duplicate(question: Question) {
    const copy = cloneQuestion(question);
    dispatch({ type: "add", question: copy, after: question.id });
    setSelectedId(copy.id);
  }
  function remove(question: Question) {
    setConfirmation({
      title: "Delete this question?",
      message:
        "It will be removed from your draft. Previously published questions and responses will be preserved.",
      run: () => {
        dispatch({ type: "delete", id: question.id });
        setSelectedId(
          draft.questions.find((item) => item.id !== question.id)?.id ?? null,
        );
      },
    });
  }
  function changeType(type: QuestionType) {
    if (!selected || type === selected.type) return;
    const replace = () => {
      const base = createQuestion(type);
      update({
        type,
        rules: [],
        settings: base.settings,
        options:
          ["multiple_choice", "dropdown"].includes(type) &&
          ["multiple_choice", "dropdown"].includes(selected.type)
            ? selected.options
            : base.options,
      });
    };
    if (
      selected.options.length &&
      !["multiple_choice", "dropdown"].includes(type)
    )
      setConfirmation({
        title: "Change question type?",
        message:
          "The choices on this draft question will be removed. Historical responses stay unchanged.",
        run: replace,
      });
    else replace();
  }
  async function navigate(href: string) {
    setBusy(true);
    try {
      await autosave.flush();
      router.push(href);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? (error.fieldErrors[0]?.message ?? error.message)
          : (error as Error).message,
      );
      setBusy(false);
    }
  }
  async function publish() {
    setBusy(true);
    try {
      const revision = await autosave.flush();
      const response = await api.publish(id, revision);
      setForm(response.form);
      setInvalidIds(new Set());
      client.invalidateQueries({ queryKey: ["forms"] });
      client.invalidateQueries({ queryKey: ["versions", id] });
      toast.success("Your form is live. Let the conversations begin!");
      router.push(`/forms/${id}/share`);
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = new Set(
          error.fieldErrors
            .map((field) => field.question_id)
            .filter((value): value is string => Boolean(value)),
        );
        setInvalidIds(fields);
        const first = [...fields][0];
        if (first) setSelectedId(first);
      }
      toast.error(
        error instanceof ApiError
          ? (error.fieldErrors[0]?.message ?? error.message)
          : (error as Error).message,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="builder-app">
      <FormHeader
        onWorkflow={() => setPanel("logic")}
        id={id}
        title={draft.title}
        active="edit"
        onNavigate={(href) => void navigate(href)}
        onRename={() => {
          setNewTitle(draft.title);
          setRenameOpen(true);
        }}
      >
        <span className={`save-status save-${autosave.status}`} role="status">
          {autosave.status === "saving" ? (
            <LoaderCircle size={13} className="animate-spin" />
          ) : autosave.status === "error" ? (
            <CloudOff size={13} />
          ) : (
            <Check size={13} />
          )}
          {autosave.status === "saving"
            ? "Saving…"
            : autosave.status === "error"
              ? "Save failed"
              : autosave.status === "unsaved"
                ? "Unsaved"
                : "Saved"}
        </span>
        <Button
          size="sm"
          variant="outline"
          className="publish-button"
          disabled={busy}
          onClick={() =>
            form.is_published &&
            !form.has_unpublished_changes &&
            !autosave.dirty
              ? void navigate(`/forms/${id}/share`)
              : void publish()
          }
        >
          {busy ? (
            <LoaderCircle className="animate-spin" size={14} />
          ) : (
            <Play size={17} />
          )}
          {form.is_published
            ? form.has_unpublished_changes || autosave.dirty
              ? "Publish edits"
              : "Share"
            : "Publish"}
        </Button>
        <button
          className="header-copy-link"
          aria-label="Copy form link"
          title="Copy form link"
          onClick={() =>
            navigator.clipboard
              .writeText(`${location.origin}${form.public_path}`)
              .then(() => toast.success("Form link copied"))
              .catch(() => toast.info("Open Share to copy your form link"))
          }
        >
          <LinkIcon size={18} />
        </button>
      </FormHeader>
      {autosave.error && (
        <div className="save-error-banner" role="alert">
          <CloudOff size={16} />
          <span>{autosave.error.message}</span>
          <button onClick={() => void autosave.retry().catch(() => {})}>
            Retry save
          </button>
          <button
            onClick={() =>
              setConfirmation({
                title: "Reload the saved version?",
                message:
                  "Your current unsaved edits will be discarded. Only do this after reviewing or copying the changes you want to keep.",
                run: () => location.reload(),
              })
            }
          >
            Reload saved version
          </button>
        </div>
      )}
      <div className="builder-layout">
        <aside
          className="builder-outline"
          style={
            {
              "--outline-pages-grow": outlineSplit,
              "--outline-endings-grow": 100 - outlineSplit,
            } as CSSProperties
          }
        >
          <div className="outline-mode">
            <span>
              <Rows2 size={16} /> Universal mode
            </span>
            <ChevronDown size={16} />
          </div>
          <QuestionList
            questions={draft.questions}
            selectedId={selected?.id ?? null}
            errors={invalidIds}
            disabled={busy}
            onSelect={setSelectedId}
            onAdd={() => setPickerOpen(true)}
            onDuplicate={duplicate}
            onDelete={remove}
            onReorder={(active, over) =>
              dispatch({ type: "reorder", active, over })
            }
          />
          <OutlineDivider value={outlineSplit} onChange={setOutlineSplit} />
          <section className="outline-endings">
            <h2>
              Endings{" "}
              <button
                className="icon-button"
                aria-label="Ending settings"
                onClick={() => setPanel("ending")}
              >
                <Plus size={17} />
              </button>
            </h2>
            <button onClick={() => setPreview(structuredClone(draft))}>
              <span>
                <Check size={13} />
              </span>
              Thank you
            </button>
          </section>
          <CreatorAssistantPlaceholder />
        </aside>
        <section className="builder-center">
          <div className="builder-toolbar">
            <Button
              size="sm"
              onClick={() => setPickerOpen(true)}
              disabled={busy || draft.questions.length >= 100}
            >
              <Plus size={17} /> Add content
            </Button>
            <button
              className="toolbar-design"
              onClick={() => setPanel("design")}
            >
              <Palette size={18} /> Design
            </button>
            <span className="toolbar-divider" />
            <button
              aria-label={mobile ? "Desktop canvas" : "Mobile canvas"}
              className="toolbar-icon"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <Monitor size={18} /> : <Smartphone size={18} />}
            </button>
            <button
              aria-label="Preview form"
              className="toolbar-icon"
              onClick={() => setPreview(structuredClone(draft))}
            >
              <Play size={19} />
            </button>
            <span className="toolbar-divider" />
            <button
              aria-label="Accessibility options"
              className="toolbar-icon"
              onClick={() =>
                toast.info("Accessibility review tools are coming soon")
              }
            >
              <Accessibility size={18} />
            </button>
            <button
              aria-label="Publication history"
              className="toolbar-icon"
              onClick={() => setHistoryOpen(true)}
            >
              <History size={18} />
            </button>
            <button
              aria-label="Languages"
              className="toolbar-icon"
              title="Languages"
              onClick={() => toast.info("Multiple languages are coming soon")}
            >
              <Languages size={18} />
            </button>
            <button
              aria-label="Form settings"
              className="toolbar-icon"
              onClick={() =>
                toast.info("Additional form settings are coming soon")
              }
            >
              <Settings size={18} />
            </button>
            <button
              aria-label="Sync to contacts"
              className="toolbar-sync"
              onClick={() => toast.info("Contact syncing is coming soon")}
            >
              <Users size={18} /> <span>Sync to contacts</span>
            </button>
            <span className="toolbar-divider" />
            <button
              aria-label="Question settings help"
              className="toolbar-icon"
              title="Edit question settings in the right panel"
              onClick={() =>
                toast.info(
                  "Select a question to edit its settings in the right panel",
                )
              }
            >
              <PanelRightClose size={18} />
            </button>
          </div>
          {selected ? (
            <QuestionCanvas
              key={selected.id}
              question={selected}
              definition={draft}
              index={selectedIndex}
              disabled={busy}
              mobile={mobile}
              invalid={invalidIds.has(selected.id)}
              onChange={update}
            />
          ) : (
            <div className="builder-empty">
              <EmptyState
                title="Every conversation starts somewhere."
                description="Add your first question and make this form your own."
              >
                <Button onClick={() => setPickerOpen(true)}>
                  <Plus size={16} /> Add your first question
                </Button>
              </EmptyState>
            </div>
          )}
        </section>
        {selected ? (
          <QuestionSettings
            question={selected}
            onChange={update}
            onTypeChange={changeType}
            disabled={busy}
            onLogic={() => setPanel("logic")}
          />
        ) : (
          <aside className="question-settings">
            <section className="settings-panel settings-footnote">
              Select a question to customise its settings.
            </section>
          </aside>
        )}
      </div>
      {form.is_published &&
        (form.has_unpublished_changes || autosave.dirty) && (
          <div className="unpublished-note">
            <span />
            You have unpublished changes
          </div>
        )}
      <QuestionPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        onSelect={add}
      />
      <CustomizationDialog
        key={panel ?? "closed"}
        panel={panel}
        config={draft.config}
        question={selected}
        questions={draft.questions}
        onConfig={(config) => dispatch({ type: "config", config })}
        onRules={(rules) => update({ rules })}
        onClose={() => setPanel(null)}
      />
      {preview && (
        <FormPreview
          definition={preview}
          initiallyMobile={mobile}
          onClose={() => setPreview(null)}
        />
      )}
      <PublicationHistory
        id={id}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      />
      <Dialog
        open={confirmation !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmation(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmation?.title}</DialogTitle>
            <DialogDescription>{confirmation?.message}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmation(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                confirmation?.run();
                setConfirmation(null);
              }}
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Give your form a name</DialogTitle>
            <DialogDescription>
              Changes stay in your draft until you publish.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              dispatch({ type: "title", title: newTitle });
              setRenameOpen(false);
            }}
          >
            <input
              className="text-field"
              aria-label="Form name"
              value={newTitle}
              maxLength={200}
              onChange={(event) => setNewTitle(event.target.value)}
              autoFocus
            />
            <DialogFooter className="mt-5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRenameOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save name</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
