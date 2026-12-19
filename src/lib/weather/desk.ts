import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Place } from "./api";

type DeskState = {
  saved: Place[];
  pin: (place: Place) => void;
  unpin: (id: number) => void;
};

export const useDesk = create<DeskState>()(
  persist(
    (set, get) => ({
      saved: [],
      pin: (place) => {
        const rest = get().saved.filter((p) => p.id !== place.id);
        set({ saved: [place, ...rest].slice(0, 8) });
      },
      unpin: (id) => set({ saved: get().saved.filter((p) => p.id !== id) }),
    }),
    { name: "northline-desk" },
  ),
);
