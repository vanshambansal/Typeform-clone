import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Typeform home">
      <span className="brand-mark" aria-hidden="true" />
      {!compact && <span className="brand-wordmark" aria-hidden="true" />}
    </Link>
  );
}

export function PoweredBy() {
  return (
    <a className="powered-by" href="/" target="_blank" rel="noreferrer">
      <span>Powered by</span>
      <span className="brand-mark" aria-hidden="true" />
      <span className="brand-wordmark" aria-hidden="true" />
    </a>
  );
}

export function EmptyState({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <Sparkles size={28} strokeWidth={1.4} />
      </span>
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </div>
  );
}

export function ErrorState({
  message,
  retry,
}: {
  message: string;
  retry?: () => void;
}) {
  return (
    <div className="error-state" role="alert">
      <h2>Let’s try that again</h2>
      <p>{message}</p>
      {retry && (
        <button className="text-link" onClick={retry}>
          Try again
        </button>
      )}
      <Link className="text-link" href="/">
        <ArrowLeft size={14} /> Back to workspace
      </Link>
    </div>
  );
}

export function LoadingState({
  label = "Getting things ready…",
}: {
  label?: string;
}) {
  return (
    <div className="loading-state" role="status">
      <span className="spinner" />
      {label}
    </div>
  );
}
