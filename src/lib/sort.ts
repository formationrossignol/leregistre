export function parseSort<T extends string>(
  sort: string | undefined,
  options: readonly T[],
  fallback: T
): T {
  return options.includes(sort as T) ? (sort as T) : fallback;
}
