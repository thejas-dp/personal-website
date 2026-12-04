import { create } from 'zustand';
import { DEFAULT_SAMPLE_SIZE, DEFAULT_SEED, sample } from '../data/seed';

// Which fake sample dataset is loaded. Same seed, same data.
interface SampleState {
  seed: number;
  size: number;
  setSample: (seed: number, size: number) => void;
}
export const useSample = create<SampleState>((set) => ({
  seed: DEFAULT_SEED,
  size: DEFAULT_SAMPLE_SIZE,
  setSample: (seed, size) => set({ seed, size }),
}));
export function useSampleData() {
  const { seed, size } = useSample();
  return sample(seed, size);
}
