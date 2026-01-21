import { create } from 'zustand';

interface CreditState {
  credits: number;
  setCredits: (credits: number) => void;
  decrement: () => void;
  increment: () => void; // Hata olursa iade için
}

export const useCreditStore = create<CreditState>((set) => ({
  credits: 0,
  setCredits: (credits) => set({ credits }),
  decrement: () => set((state) => ({ credits: state.credits - 1 })),
  increment: () => set((state) => ({ credits: state.credits + 1 })),
}));