import {
  Paperclip,
  AlignLeft,
  ChevronDown,
  Hash,
  List,
  Mail,
  Star,
  ThumbsUp,
  Type,
} from "lucide-react";
import { typeDetails, type QuestionType } from "@/lib/forms";

const icons = {
  file_upload: Paperclip,
  short_text: Type,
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
