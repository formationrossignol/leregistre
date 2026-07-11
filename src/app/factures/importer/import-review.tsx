"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Upload, X, AlertTriangle } from "lucide-react";
import { analyserImport, importerFactures, type LigneImport, type ImportResult } from "@/lib/actions/import";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type ClientOption = { id: string; nom: string; prenom: string | null; societe: string | null };

type Row = LigneImport & { clientId: string; statut: "NON_PAYE" | "PAYE"; ignoree: boolean };

function nomClient(c: ClientOption) {
  return c.societe || `${c.prenom ?? ""} ${c.nom}`.trim();
}

function deviner(clients: ClientOption[], nomGuess: string): string {
  if (!nomGuess) return "";
  const cible = nomGuess.toLowerCase();
  const trouve = clients.find((c) => nomClient(c).toLowerCase().includes(cible) || cible.includes(nomClient(c).toLowerCase()));
  return trouve?.id ?? "";
}

export function ImportReview({ clients }: { clients: ClientOption[] }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<ImportResult | null>(null);

  function analyser() {
    if (files.length === 0) return;
    startTransition(async () => {
      const formData = new FormData();
      files.forEach((f) => formData.append("fichiers", f));
      const candidates = await analyserImport(formData);
      setRows(
        candidates.map((c) => ({
          ...c,
          clientId: deviner(clients, c.clientNom),
          statut: "PAYE",
          ignoree: false,
        }))
      );
    });
  }

  function update(i: number, patch: Partial<Row>) {
    setRows((prev) => prev?.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) ?? null);
  }

  function confirmer() {
    if (!rows) return;
    const aTraiter = rows.filter((r) => !r.ignoree && r.montant !== null);
    if (aTraiter.length === 0) {
      toast.error("Aucune ligne à importer");
      return;
    }
    startTransition(async () => {
      const res = await importerFactures(
        aTraiter.map((r) => ({
          numero: r.numero,
          date: r.date,
          clientId: r.clientId || undefined,
          clientNomNouveau: r.clientId ? undefined : r.clientNom || "Client importé",
          montant: r.montant as number,
          statut: r.statut,
        }))
      );
      setResult(res);
      if (res.reussies > 0) toast.success(`${res.reussies} facture${res.reussies > 1 ? "s" : ""} importée${res.reussies > 1 ? "s" : ""}`);
      if (res.echouees.length > 0) toast.error(`${res.echouees.length} échec${res.echouees.length > 1 ? "s" : ""} — voir le détail ci-dessous`);
    });
  }

  if (result) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-3">
          <p className="text-sm">
            <strong className="text-secondary">{result.reussies}</strong> facture{result.reussies > 1 ? "s" : ""} importée{result.reussies > 1 ? "s" : ""} avec succès.
          </p>
          {result.echouees.length > 0 && (
            <div className="space-y-1">
              <p className="text-sm text-destructive">Échecs :</p>
              <ul className="text-sm text-ink-soft list-disc pl-5">
                {result.echouees.map((e, i) => (
                  <li key={i}>{e.numero} — {e.raison}</li>
                ))}
              </ul>
            </div>
          )}
          <Button asChild size="sm">
            <Link href="/factures">Retour aux factures</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!rows) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-4">
          <p className="text-sm text-ink-soft">
            Fichiers CSV (export d&apos;un tableur) ou PDF (facture numérique avec texte —
            les PDF scannés/images ne sont pas pris en charge, faute de couche texte à lire).
          </p>
          <Input
            type="file"
            multiple
            accept=".csv,.pdf,text/csv,application/pdf"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
          {files.length > 0 && (
            <ul className="text-sm text-ink-soft space-y-1">
              {files.map((f, i) => (
                <li key={i} className="flex items-center justify-between gap-2">
                  <span className="truncate">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="text-ink-faint hover:text-destructive"
                    aria-label={`Retirer ${f.name}`}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Button onClick={analyser} disabled={files.length === 0 || isPending}>
            <Upload className="size-4" />
            {isPending ? "Analyse…" : "Analyser"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-soft">
        Vérifiez et corrigez chaque ligne avant confirmation — les champs non détectés sont à
        compléter manuellement.
      </p>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">Source</TableHead>
              <TableHead>N°</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Client</TableHead>
              <TableHead className="text-right">Montant</TableHead>
              <TableHead>Statut</TableHead>
              <TableHead className="pr-6">Ignorer</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r, i) => (
              <TableRow key={i} className={r.ignoree ? "opacity-40" : ""}>
                <TableCell className="pl-6 max-w-40 truncate text-xs text-ink-faint" title={r.source}>
                  {r.source}
                  {r.erreur && (
                    <span className="ml-1 inline-flex items-center gap-1 text-destructive" title={r.erreur}>
                      <AlertTriangle className="size-3" />
                    </span>
                  )}
                </TableCell>
                <TableCell className="p-1">
                  <Input
                    value={r.numero}
                    onChange={(e) => update(i, { numero: e.target.value })}
                    className="h-7 w-28"
                    placeholder="Auto"
                  />
                </TableCell>
                <TableCell className="p-1">
                  <Input
                    type="date"
                    value={r.date}
                    onChange={(e) => update(i, { date: e.target.value })}
                    className="h-7 w-36"
                  />
                </TableCell>
                <TableCell className="p-1">
                  <div className="flex flex-col gap-1">
                    <Select value={r.clientId} onValueChange={(v) => update(i, { clientId: v })}>
                      <SelectTrigger size="sm" className="h-7 w-40">
                        <SelectValue placeholder="Choisir…" />
                      </SelectTrigger>
                      <SelectContent>
                        {clients.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {nomClient(c)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {!r.clientId && (
                      <Input
                        value={r.clientNom}
                        onChange={(e) => update(i, { clientNom: e.target.value })}
                        placeholder="+ nouveau client"
                        className="h-7 w-40 text-xs"
                      />
                    )}
                  </div>
                </TableCell>
                <TableCell className="p-1">
                  <Input
                    type="number"
                    step="0.01"
                    value={r.montant ?? ""}
                    onChange={(e) => update(i, { montant: e.target.value ? Number(e.target.value) : null })}
                    className="h-7 w-24 text-right font-mono"
                  />
                </TableCell>
                <TableCell className="p-1">
                  <Select value={r.statut} onValueChange={(v) => update(i, { statut: v as Row["statut"] })}>
                    <SelectTrigger size="sm" className="h-7 w-28">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PAYE">Payée</SelectItem>
                      <SelectItem value="NON_PAYE">Non payée</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="pr-6 p-1 text-center">
                  <input
                    type="checkbox"
                    checked={r.ignoree}
                    onChange={(e) => update(i, { ignoree: e.target.checked })}
                    className="size-4"
                    aria-label={`Ignorer la ligne ${r.source}`}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      <div className="flex items-center gap-2">
        <Button variant="outline" onClick={() => setRows(null)} disabled={isPending}>
          Annuler
        </Button>
        <Button onClick={confirmer} disabled={isPending}>
          {isPending ? "Import…" : "Confirmer l'import"}
        </Button>
      </div>
    </div>
  );
}
