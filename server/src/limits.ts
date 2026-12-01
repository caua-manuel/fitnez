type Count = (key: string, window: number, expires: number, max: number) => boolean;

// Janelas fixas, como no Capi, com uma instância para todas as localidades.
export function createLimits(count: Count) {
  return (hash: string, route: string, now: number): boolean => {
    const minute = Math.floor(now / 60_000);
    const hour = Math.floor(now / 3_600_000);
    return count(route, minute, (minute + 1) * 60_000, 120)
      && count(hash, hour, (hour + 1) * 3_600_000, 30);
  };
}
