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
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import type { Question, QuestionOption } from "@/lib/forms";

function ChoiceRow({
  option,
  index,
  disabled,
  last,
  onLabel,
  onDelete,
  onMove,
}: {
  option: QuestionOption;
  index: number;
  disabled: boolean;
  last: boolean;
  onLabel: (label: string) => void;
  onDelete: () => void;
  onMove: (delta: number) => void;
}) {
  const {
    setNodeRef,
    transform,
    transition,
    attributes,
    listeners,
    isDragging,
  } = useSortable({ id: option.id, disabled });
  return (
    <div
      ref={setNodeRef}
      className={`canvas-option${isDragging ? " is-dragging" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        className="choice-drag-handle"
        aria-label={`Drag choice ${index + 1}`}
        title="Drag to reorder; Space then arrows with keyboard"
        disabled={disabled}
        {...attributes}
        {...listeners}
      >
        <GripVertical size={14} />
      </button>
      <span className="choice-letter">{String.fromCharCode(65 + index)}</span>
      <input
        aria-label={`Choice ${index + 1}`}
        placeholder={`Choice ${index + 1}`}
        value={option.label}
        maxLength={500}
        disabled={disabled}
        onChange={(event) => onLabel(event.target.value)}
      />
      <div className="canvas-option-actions">
        <button
          aria-label={`Move choice ${index + 1} up`}
          disabled={disabled || index === 0}
          onClick={() => onMove(-1)}
        >
          <ArrowUp size={13} />
        </button>
        <button
          aria-label={`Move choice ${index + 1} down`}
          disabled={disabled || last}
          onClick={() => onMove(1)}
        >
          <ArrowDown size={13} />
        </button>
        <button
          aria-label={`Delete choice ${index + 1}`}
          disabled={disabled}
          onClick={onDelete}
        >
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

export function QuestionOptions({
  question,
  disabled,
  onChange,
}: {
  question: Question;
  disabled: boolean;
  onChange: (changes: Partial<Question>) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= question.options.length)
      return;
    const options = [...question.options];
    options.splice(to, 0, options.splice(from, 1)[0]);
    onChange({ options });
  }
  function end(event: DragEndEvent) {
    if (!event.over) return;
    move(
      question.options.findIndex((option) => option.id === event.active.id),
      question.options.findIndex((option) => option.id === event.over!.id),
    );
  }
  return (
    <DndContext
      id={`choices-${question.id}`}
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={end}
    >
      <SortableContext
        items={question.options.map((option) => option.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="canvas-options">
          {question.options.map((option, index) => (
            <ChoiceRow
              key={option.id}
              option={option}
              index={index}
              disabled={disabled}
              last={index === question.options.length - 1}
              onLabel={(label) =>
                onChange({
                  options: question.options.map((item) =>
                    item.id === option.id ? { ...item, label } : item,
                  ),
                })
              }
              onMove={(delta) => move(index, index + delta)}
              onDelete={() =>
                onChange({
                  options: question.options.filter(
                    (item) => item.id !== option.id,
                  ),
                  rules: question.rules?.filter(
                    (rule) => rule.value !== option.id,
                  ),
                })
              }
            />
          ))}
          <button
            className="add-choice"
            disabled={disabled || question.options.length >= 50}
            onClick={() =>
              onChange({
                options: [
                  ...question.options,
                  { id: crypto.randomUUID(), label: "" },
                ],
              })
            }
          >
            <Plus size={15} /> Add choice
          </button>
        </div>
      </SortableContext>
    </DndContext>
  );
}
