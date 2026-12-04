import { createContext, useContext } from "react";
import type { DonorAccessState } from "./DonorAccessProvider";

export type DonorAccessContextValue = {
  state: DonorAccessState;
  errorMessage: string;
  retry: () => void;
  logoutDonor: () => Promise<void>;
};

export const DonorAccessContext =
  createContext<DonorAccessContextValue | null>(null);

export function useDonorAccess(): DonorAccessContextValue {
  const context = useContext(DonorAccessContext);
  if (!context) {
    throw new Error("DonorAccessProvider is required for donor access state.");
  }
  return context;
}
