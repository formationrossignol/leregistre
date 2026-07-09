export type ViewMode = "liste" | "bloc";

export function getView(view: string | undefined, defaultView: ViewMode = "bloc"): ViewMode {
  return view === "liste" || view === "bloc" ? view : defaultView;
}
