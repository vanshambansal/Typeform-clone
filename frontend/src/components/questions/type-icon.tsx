import {
  Paperclip,
  AlignLeft,
  ChevronDown,
  Hash,
  List,
  Mail,
  Star,
  ThumbsUp,
} from "lucide-react";
import { typeDetails, type QuestionType } from "@/lib/forms";

function ShortTextIcon({
  size = 16,
  strokeWidth = 1.7,
}: {
  size?: number;
  strokeWidth?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 8h16M4 16h9" />
    </svg>
  );
}

const icons = {
  file_upload: Paperclip,
  short_text: ShortTextIcon,
  long_text: AlignLeft,
  multiple_choice: List,
  dropdown: ChevronDown,
  email: Mail,
  number: Hash,
  yes_no: ThumbsUp,
  rating: Star,
};

export function TypeIcon({
  type,
  size = 16,
  badge = true,
}: {
  type: QuestionType;
  size?: number;
  badge?: boolean;
}) {
  const Icon = icons[type];
  return badge ? (
    <span className="type-icon" style={{ background: typeDetails[type].color }}>
      <Icon size={size} strokeWidth={1.7} />
    </span>
  ) : (
    <Icon size={size} strokeWidth={1.7} />
  );
}
