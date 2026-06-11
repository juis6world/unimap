import { create } from 'zustand';

export type AuthDialogMode = 'signIn' | 'register';

type RoomDialogState = {
  isOpen: boolean;
  buildingCode: string | null;
  codeId: string | null;
};

type UiState = {
  authDialog: {
    isOpen: boolean;
    mode: AuthDialogMode;
  };
  roomDialog: RoomDialogState;
  openAuthDialog: (mode?: AuthDialogMode) => void;
  closeAuthDialog: () => void;
  setAuthDialogMode: (mode: AuthDialogMode) => void;
  openRoomDialog: (buildingCode: string, codeId: string) => void;
  closeRoomDialog: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  authDialog: { isOpen: false, mode: 'signIn' },
  roomDialog: { isOpen: false, buildingCode: null, codeId: null },
  openAuthDialog: (mode = 'signIn') => set({ authDialog: { isOpen: true, mode } }),
  closeAuthDialog: () => set((state) => ({ authDialog: { ...state.authDialog, isOpen: false } })),
  setAuthDialogMode: (mode) => set((state) => ({ authDialog: { ...state.authDialog, mode } })),
  openRoomDialog: (buildingCode, codeId) =>
    set({ roomDialog: { isOpen: true, buildingCode, codeId } }),
  closeRoomDialog: () => set((state) => ({ roomDialog: { ...state.roomDialog, isOpen: false } })),
}));
