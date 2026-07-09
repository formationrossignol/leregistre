"use client";

import { useRef, useState } from "react";
import { enregistrerSignatureDevis } from "@/lib/actions/devis";
import { Button } from "@/components/ui/button";

export function SignaturePad({ devisId }: { devisId: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [saved, setSaved] = useState(false);

  function getPos(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function start(e: React.PointerEvent<HTMLCanvasElement>) {
    drawing.current = true;
    const ctx = canvasRef.current?.getContext("2d");
    const { x, y } = getPos(e);
    ctx?.beginPath();
    ctx?.moveTo(x, y);
  }

  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    const { x, y } = getPos(e);
    if (ctx) {
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.strokeStyle = "#111";
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  }

  function end() {
    drawing.current = false;
  }

  function clear() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    setSaved(false);
  }

  async function valider() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    await enregistrerSignatureDevis(devisId, dataUrl);
    setSaved(true);
  }

  return (
    <div className="space-y-2 print:hidden">
      <p className="text-sm text-muted-foreground">
        Signature du client (tactile ou souris)
      </p>
      <canvas
        ref={canvasRef}
        width={400}
        height={150}
        className="border rounded-md bg-white touch-none w-full max-w-md"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />
      <div className="flex gap-2">
        <Button type="button" size="sm" variant="outline" onClick={clear}>
          Effacer
        </Button>
        <Button type="button" size="sm" onClick={valider} disabled={saved}>
          {saved ? "Signé ✓" : "Valider la signature"}
        </Button>
      </div>
    </div>
  );
}
