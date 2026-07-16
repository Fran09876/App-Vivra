import { create } from 'zustand';

interface FavoritesState {
  ids: Set<string>;
  toggle:    (id: string) => void;
  isFavorite:(id: string) => boolean;
  setAll:    (ids: string[]) => void;
}

export const useFavoritesStore = create<FavoritesState>((set, get) => ({
  ids: new Set(),

  toggle: (id) => set((s) => {
    const next = new Set(s.ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return { ids: next };
  }),

  isFavorite: (id) => get().ids.has(id),

  setAll: (ids) => set({ ids: new Set(ids) }),
}));
