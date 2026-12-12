"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Copy,
  Globe2,
  Link as LinkIcon,
  LockKeyhole,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ErrorState, LoadingState } from "@/components/brand";
import { FormHeader } from "@/components/form-header";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api";
import "./sharing.css";

export function Sharing({ id }: { id: string }) {
  const client = useQueryClient();
  const draft = useQuery({
    queryKey: ["draft", id],
    queryFn: () => api.draft(id),
    staleTime: 0,
  });
  const [confirmClose, setConfirmClose] = useState(false);
  const [copied, setCopied] = useState(false);
  const linkField = useRef<HTMLInputElement>(null);
  const [origin] = useState(() =>
    typeof window !== "undefined" ? window.location.origin : "",
  );
  const publication = useMutation({
    mutationFn: async (close: boolean) =>
      close ? api.unpublish(id) : api.publish(id, draft.data!.revision),
    onSuccess: (_result, close) => {
      toast.success(
        close
          ? "Your form is now closed. Your responses are safe."
          : "Your form is live!",
      );
      setConfirmClose(false);
      client.invalidateQueries({ queryKey: ["draft", id] });
      client.invalidateQueries({ queryKey: ["forms"] });
      client.invalidateQueries({ queryKey: ["versions", id] });
    },
    onError: (error) => {
      toast.error(error.message);
      client.invalidateQueries({ queryKey: ["draft", id] });
    },
  });
  async function copy() {
    try {
      await navigator.clipboard.writeText(linkField.current?.value ?? "");
      setCopied(true);
      toast.success("Link copied. Share something worth answering.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      linkField.current?.select();
      toast.info("Select and copy the link above.");
    }
  }
  if (draft.isPending) return <LoadingState />;
  if (draft.error)
    return (
      <ErrorState message={draft.error.message} retry={() => draft.refetch()} />
    );
  const form = draft.data.form;
  return (
    <div className="sharing-app">
      <FormHeader id={id} title={form.title} active="share">
        <Button size="sm" variant="outline" asChild>
          <Link href={`/forms/${id}/edit`}>Edit form</Link>
        </Button>
      </FormHeader>
      <main className="sharing-content">
        <div className="sharing-heading">
          <span className="eyebrow">
            <Send size={14} /> SHARE YOUR TYPEFORM
          </span>
          <h1>
            Good questions deserve
            <br />
            to get out there.
          </h1>
          <p>Share a link. Start a conversation. See what you discover.</p>
        </div>
        <div className="sharing-grid">
          <section className="share-card">
            <div className="share-card-title">
              <span className="share-link-icon">
                <LinkIcon size={21} />
              </span>
              <div>
                <h2>Share the link</h2>
                <p>One link. A world of possibilities.</p>
              </div>
            </div>
            <label className="share-link-label" htmlFor="public-link">
              Your form’s link
            </label>
            <div className="share-link-field">
              <input
                id="public-link"
                ref={linkField}
                readOnly
                value={`${origin}${form.public_path}`}
                onFocus={(event) => event.target.select()}
              />
              <Button onClick={() => void copy()}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>
            <div
              className={`publication-status ${form.is_published ? "is-live" : "is-closed"}`}
            >
              {form.is_published ? (
                <Globe2 size={17} />
              ) : (
                <LockKeyhole size={17} />
              )}
              <div>
                <strong>
                  {form.is_published
                    ? "Your form is live"
                    : "Your form is not published"}
                </strong>
                <p>
                  {form.is_published
                    ? form.has_unpublished_changes
                      ? "You have saved changes that haven’t been published yet."
                      : "Anyone with the link can respond. No login needed."
                    : "Publish when you’re ready to start collecting responses."}
                </p>
              </div>
            </div>
            <div className="share-actions">
              {!form.is_published || form.has_unpublished_changes ? (
                <Button
                  disabled={publication.isPending}
                  onClick={() => publication.mutate(false)}
                >
                  {publication.isPending
                    ? "Publishing…"
                    : form.is_published
                      ? "Publish edits"
                      : "Publish form"}
                </Button>
              ) : (
                <Button asChild>
                  <a href={form.public_path} target="_blank" rel="noreferrer">
                    Open live form <ArrowUpRight size={16} />
                  </a>
                </Button>
              )}
              <Button variant="outline" asChild>
                <Link href={`/forms/${id}/results`}>View results</Link>
              </Button>
            </div>
            <div className="share-tip">
              <CheckCheck size={16} />
              <span>
                Edits stay in your draft until you publish. Your share link
                always stays the same.
              </span>
            </div>
            {form.is_published && (
              <button
                className="close-form-link"
                onClick={() => setConfirmClose(true)}
              >
                Close this form to new responses
              </button>
            )}
          </section>
          <aside className="share-art">
            <div className="share-art-orbit" />
            <div className="share-art-orbit second" />
            <div className="share-art-icon">
              <Send size={39} strokeWidth={1.2} />
            </div>
            <span className="share-art-label">
              A LITTLE CURIOSITY GOES A LONG WAY
            </span>
            <h2>
              Make room
              <br />
              for their story.
            </h2>
            <p>
              A form that feels like a conversation.
              <br />
              Answers that bring you closer.
            </p>
            <span className="share-art-bottom">Made with typeform</span>
          </aside>
        </div>
        <div className="sharing-footer">
          <Globe2 size={15} />
          <span>Share the same link whenever you publish an update.</span>
        </div>
      </main>
      <Dialog open={confirmClose} onOpenChange={setConfirmClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Close your form?</DialogTitle>
            <DialogDescription>
              New visitors and people still answering will not be able to
              submit. Existing responses and the share link are preserved. You
              can publish again anytime.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmClose(false)}>
              Keep it open
            </Button>
            <Button
              disabled={publication.isPending}
              onClick={() => publication.mutate(true)}
            >
              {publication.isPending ? "Closing…" : "Close form"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
