"use client";

import { useState, useTransition } from "react";
import { MoreVertical, Copy, Trash2, ArchiveRestore, Pencil } from "lucide-react";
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
}: {
  onDuplicate?: () => Promise<void>;
  onTrash?: () => Promise<void>;
  trashLabel?: string;
  trashDestructive?: boolean;
  onRename?: (nouveauNom: string) => Promise<void>;
  renameCurrentValue?: string;
}) {
  const [pending, startTransition] = useTransition();
  const [renameOpen, setRenameOpen] = useState(false);
  const [nom, setNom] = useState(renameCurrentValue ?? "");

  if (!onDuplicate && !onTrash && !onRename) return null;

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
    </>
  );
}
