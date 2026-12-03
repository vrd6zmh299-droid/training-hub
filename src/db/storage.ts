/**
 * Asks the browser not to evict our data under storage pressure.
 * iOS Safari in particular may clear IndexedDB for sites that aren't
 * installed to the home screen, so we ask once and show the result.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

export async function storageEstimate(): Promise<{ usedMB: number; quotaMB: number; persisted: boolean } | null> {
  if (!navigator.storage?.estimate) return null;
  const est = await navigator.storage.estimate();
  const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
  return {
    usedMB: Math.round(((est.usage ?? 0) / 1048576) * 10) / 10,
    quotaMB: Math.round((est.quota ?? 0) / 1048576),
    persisted,
  };
}
