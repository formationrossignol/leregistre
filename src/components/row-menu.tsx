"use client";

import { useState, useTransition } from "react";
import { MoreVertical, Copy, Trash2, ArchiveRestore, Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function RowMenu({
  onDuplicate,
  onTrash,
  trashLabel = "Mettre à la corbeille",
  trashDestructive = true,
  onRename,
  renameCurrentValue,
  onRestore,
  onDeleteForever,
  deleteForeverLabel = "Élément",
}: {
  onDuplicate?: () => Promise<void>;
  onTrash?: () => Promise<void>;
  trashLabel?: string;
  trashDestructive?: boolean;
  onRename?: (nouveauNom: string) => Promise<void>;
  renameCurrentValue?: string;
  onRestore?: () => Promise<void>;
  onDeleteForever?: () => Promise<{ error?: string } | void>;
  /** Nom affiché dans la confirmation de suppression définitive, ex. "la facture 2026-0007". */
  deleteForeverLabel?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [renameOpen, setRenameOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [nom, setNom] = useState(renameCurrentValue ?? "");

  if (!onDuplicate && !onTrash && !onRename && !onRestore && !onDeleteForever) return null;

  function submitDeleteForever() {
    if (!onDeleteForever) return;
    startTransition(async () => {
      const result = await onDeleteForever();
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      setConfirmOpen(false);
    });
  }

  function submitRename() {
    if (!onRename) return;
    const trimmed = nom.trim();
    if (!trimmed) return;
    startTransition(() => void onRename(trimmed));
    setRenameOpen(false);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            size="icon"
            variant="ghost"
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
          >
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
          {onRename && (
            <DropdownMenuItem
              onSelect={() => {
                setNom(renameCurrentValue ?? "");
                setRenameOpen(true);
              }}
            >
              <Pencil />
              Renommer
            </DropdownMenuItem>
          )}
          {onDuplicate && (
            <DropdownMenuItem
              onSelect={() => startTransition(() => void onDuplicate())}
            >
              <Copy />
              Dupliquer
            </DropdownMenuItem>
          )}
          {onTrash && (
            <DropdownMenuItem
              variant={trashDestructive ? "destructive" : "default"}
              onSelect={() => startTransition(() => void onTrash())}
            >
              {trashDestructive ? <Trash2 /> : <ArchiveRestore />}
              {trashLabel}
            </DropdownMenuItem>
          )}
          {onRestore && (
            <DropdownMenuItem onSelect={() => startTransition(() => void onRestore())}>
              <ArchiveRestore />
              Restaurer
            </DropdownMenuItem>
          )}
          {onDeleteForever && (
            <DropdownMenuItem variant="destructive" onSelect={() => setConfirmOpen(true)}>
              <Trash2 />
              Supprimer définitivement
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {onRename && (
        <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
          <DialogContent onClick={(e) => e.stopPropagation()}>
            <DialogHeader>
              <DialogTitle>Renommer</DialogTitle>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="row-rename">Nom</Label>
              <Input
                id="row-rename"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitRename();
                }}
                autoFocus
              />
            </div>
            <Button onClick={submitRename} disabled={pending} className="w-full">
              Enregistrer
            </Button>
          </DialogContent>
        </Dialog>
      )}

      {onDeleteForever && (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogContent onClick={(e) => e.stopPropagation()}>
            <DialogHeader>
              <DialogTitle>Supprimer définitivement ?</DialogTitle>
              <DialogDescription>
                {deleteForeverLabel} sera effacé sans possibilité de restauration.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
                Annuler
              </Button>
              <Button type="button" variant="destructive" onClick={submitDeleteForever} disabled={pending}>
                Supprimer définitivement
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
