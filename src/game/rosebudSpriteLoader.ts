const rosebudImages = new Map<string, HTMLImageElement>();
const rosebudFailed = new Set<string>();
const listeners = new Map<string, Set<() => void>>();

/** Loads an imported local Rosebud WebP and returns it once decoded. */
export function getRosebudSpriteImage(src: string | undefined, characterId: string): HTMLImageElement | null {
  if (!src || typeof Image === 'undefined' || rosebudFailed.has(src)) return null;
  let image = rosebudImages.get(src);
  if (!image) {
    image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      listeners.get(characterId)?.forEach((listener) => listener());
    };
    image.onerror = () => {
      rosebudFailed.add(src);
      listeners.get(characterId)?.forEach((listener) => listener());
    };
    rosebudImages.set(src, image);
    image.src = src;
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

export function subscribeRosebudSpriteLoaded(characterId: string, listener: () => void): () => void {
  const group = listeners.get(characterId) ?? new Set<() => void>();
  group.add(listener);
  listeners.set(characterId, group);
  return () => {
    group.delete(listener);
    if (group.size === 0) listeners.delete(characterId);
  };
}
