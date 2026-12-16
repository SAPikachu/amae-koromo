import { DependencyList, useEffect, useState } from "react";
import { networkError } from "./notify";

// Share in-flight requests as well as their results across views.
const cache = new Map<string, unknown>();

export function useAsync<T>(value: T | Promise<T>, cacheKey?: string): T | undefined {
  const [resolved, setResolved] = useState<{ promise: Promise<T>; result: T }>();
  useEffect(() => {
    if (!(value instanceof Promise)) return;
    let cancelled = false;
    value.then(
      (result) => {
        if (cacheKey && cache.get(cacheKey) === value) cache.set(cacheKey, result);
        if (!cancelled) setResolved({ promise: value, result });
      },
      (error) => {
        if (cacheKey && cache.get(cacheKey) === value) cache.delete(cacheKey);
        console.error(error);
        if (!cancelled) networkError();
      }
    );
    return () => {
      cancelled = true;
    };
  }, [value, cacheKey]);
  if (!(value instanceof Promise)) return value;
  return resolved?.promise === value ? resolved.result : undefined;
}

export function useAsyncFactory<T>(factory: () => Promise<T>, deps: DependencyList, cacheKey: string) {
  const key = `${cacheKey}-${deps.join(",")}`;
  if (!cache.has(key)) cache.set(key, factory());
  return useAsync(cache.get(key) as T | Promise<T>, key);
}
