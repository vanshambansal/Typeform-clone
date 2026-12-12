"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  MoreHorizontal,
  Plus,
  Trash2,
} from "lucide-react";
import { TypeIcon } from "@/components/questions/type-icon";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { typeDetails, type Question } from "@/lib/forms";
import { cn } from "@/lib/utils";

interface RowProps {
  question: Question;
  index: number;
  selected: boolean;
  invalid: boolean;
  disabled: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onMove: (delta: number) => void;
  first: boolean;
  last: boolean;
  atLimit: boolean;
}

function QuestionRow({
  question,
  index,
  selected,
  invalid,
  disabled,
  onSelect,
  onDuplicate,
  onDelete,
  onMove,
  first,
  last,
  atLimit,
}: RowProps) {
  const {
    setNodeRef,
    transform,
    transition,
    isDragging,
    attributes,
    listeners,
  } = useSortable({ id: question.id, disabled });
  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(
          transform ? { ...transform, x: 0 } : null,
        ),
        transition: transition,
      }}
      className={cn(
        "outline-question",
        selected && "is-selected",
        isDragging && "is-dragging",
        invalid && "has-error",
      )}
      onPointerDown={(event) => listeners?.onPointerDown?.(event)}
      title="Drag to reorder this question"
    >
      <button
        className="drag-handle"
        aria-label={`Drag question ${index + 1}`}
        {...attributes}
        onKeyDown={(event) => listeners?.onKeyDown?.(event)}
        disabled={disabled}
      >
        <GripVertical size={13} />
      </button>
      <button className="outline-question-select" onClick={onSelect}>
        <span
          className="outline-number"
          style={{ background: typeDetails[question.type].color }}
        >
          <TypeIcon type={question.type} badge={false} size={16} />
          {index + 1}
        </span>
        <span>{question.title || "Your question here"}</span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            className="question-options-button"
            aria-label={`Options for question ${index + 1}`}
            disabled={disabled}
          >
            <MoreHorizontal size={15} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem disabled={atLimit} onClick={onDuplicate}>
            <Copy /> Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem disabled={first} onClick={() => onMove(-1)}>
            <ArrowUp /> Move up
          </DropdownMenuItem>
          <DropdownMenuItem disabled={last} onClick={() => onMove(1)}>
            <ArrowDown /> Move down
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2 /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function QuestionList({
  questions,
  selectedId,
  errors,
  disabled,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
  onReorder,
}: {
  questions: Question[];
  selectedId: string | null;
  errors: Set<string>;
  disabled: boolean;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDuplicate: (question: Question) => void;
  onDelete: (question: Question) => void;
  onReorder: (active: string, over: string) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function end(event: DragEndEvent) {
    if (event.over && event.active.id !== event.over.id)
      onReorder(String(event.active.id), String(event.over.id));
  }
  return (
    <section className="outline-pages">
      <h2>
        Pages <span>{questions.length}</span>
      </h2>
      <DndContext
        id="question-outline"
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={end}
      >
        <SortableContext
          items={questions.map((question) => question.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="outline-scroll creator-scroll">
            <div className="outline-list">
              {questions.map((question, index) => (
                <QuestionRow
                  key={question.id}
                  question={question}
                  index={index}
                  selected={question.id === selectedId}
                  invalid={errors.has(question.id)}
                  disabled={disabled}
                  first={index === 0}
                  last={index === questions.length - 1}
                  atLimit={questions.length >= 100}
                  onSelect={() => onSelect(question.id)}
                  onDuplicate={() => onDuplicate(question)}
                  onDelete={() => onDelete(question)}
                  onMove={(delta) =>
                    onReorder(question.id, questions[index + delta].id)
                  }
                />
              ))}
            </div>
          </div>
        </SortableContext>
      </DndContext>
      <button
        className="outline-add"
        disabled={disabled || questions.length >= 100}
        onClick={onAdd}
      >
        <Plus size={18} /> Add content
      </button>
    </section>
  );
}
