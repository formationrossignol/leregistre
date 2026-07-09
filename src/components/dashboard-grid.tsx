"use client";

import { useEffect, useState } from "react";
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
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, RotateCcw } from "lucide-react";

const STORAGE_KEY = "dashboard-order-v1";

export type DashboardBlock = {
  id: string;
  content: React.ReactNode;
};

function SortableBlock({ id, content }: DashboardBlock) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
      }}
      className="relative"
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label="Déplacer ce bloc"
        className="absolute right-2 top-2 z-10 flex size-7 cursor-grab items-center justify-center rounded-md text-muted-foreground/60 hover:bg-accent hover:text-foreground active:cursor-grabbing touch-none"
      >
        <GripVertical className="size-4" />
      </button>
      {content}
    </div>
  );
}

export function DashboardGrid({ blocks }: { blocks: DashboardBlock[] }) {
  const defaultOrder = blocks.map((b) => b.id);
  const [order, setOrder] = useState<string[]>(defaultOrder);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // localStorage n'existe pas côté serveur : lecture différée au montage
    // pour éviter un mismatch d'hydratation, donc setState hors du rendu initial.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (!stored) return;
    try {
      const parsedIds: string[] = JSON.parse(stored);
      // Fusionne : garde l'ordre mémorisé, ajoute les nouveaux blocs à la fin,
      // retire ceux qui n'existent plus (ex: bloc masqué faute de données).
      const known = parsedIds.filter((id) => defaultOrder.includes(id));
      const missing = defaultOrder.filter((id) => !known.includes(id));
      setOrder([...known, ...missing]);
    } catch {
      setOrder(defaultOrder);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setOrder((prev) => {
      const oldIndex = prev.indexOf(String(active.id));
      const newIndex = prev.indexOf(String(over.id));
      const next = arrayMove(prev, oldIndex, newIndex);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }

  function reset() {
    window.localStorage.removeItem(STORAGE_KEY);
    setOrder(defaultOrder);
  }

  const byId = new Map(blocks.map((b) => [b.id, b]));
  const orderedBlocks = order.map((id) => byId.get(id)).filter(Boolean) as DashboardBlock[];

  if (!ready) {
    return <div className="space-y-6">{blocks.map((b) => <div key={b.id}>{b.content}</div>)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end -mb-3">
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3" />
          Réinitialiser l&apos;agencement
        </button>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <div className="space-y-6">
            {orderedBlocks.map((b) => (
              <SortableBlock key={b.id} id={b.id} content={b.content} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
