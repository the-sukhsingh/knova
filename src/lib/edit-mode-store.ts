import { useSyncExternalStore } from "react";

type EditModeState = { available: boolean; editMode: boolean };

let state: EditModeState = { available: false, editMode: false };
const listeners = new Set<() => void>();

function set(next: Partial<EditModeState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const serverState: EditModeState = { available: false, editMode: false };

export function useEditModeState() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

export const editModeStore = {
  setAvailable: (available: boolean) =>
    set(available ? { available } : { available, editMode: false }),
  setEditMode: (editMode: boolean) => set({ editMode }),
  toggle: () => set({ editMode: !state.editMode }),
};
