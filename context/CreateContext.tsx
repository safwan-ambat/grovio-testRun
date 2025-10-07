"use client";

import { getSocial } from "@/action/getSocial";
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useAuth } from "@clerk/nextjs";

interface GrovioContextType {
  social: any;
  isLoading: boolean;
  setSocial: (social: any) => void;
  setIsLoading: (loading: boolean) => void;
  selectedSocial: string | null;
  setSelectedSocial: (social: string | null) => void;
}

const GrovioContext = createContext<GrovioContextType | undefined>(undefined);

export function GrovioProvider({ children }: { children: ReactNode }) {
  const [social, setSocial] = useState({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedSocial, setSelectedSocial] = useState<string | null>(null);

  const { orgId, isLoaded: authLoaded } = useAuth();

  // Fetch social data only after Clerk auth is ready and organization is set
  useEffect(() => {
    if (!authLoaded || !orgId) {
      return;
    }

    const fetchSocial = async () => {
      setIsLoading(true);
      try {
        const socialData = await getSocial();
        console.log("Fetched social data:", socialData);
        setSocial(socialData);
      } catch (error) {
        console.error("Error fetching social data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSocial();
  }, [authLoaded, orgId]);

  return (
    <GrovioContext.Provider
      value={{
        social,
        isLoading,
        setSocial,
        setIsLoading,
        selectedSocial,
        setSelectedSocial,
      }}
    >
      {children}
    </GrovioContext.Provider>
  );
}

export function useGrovioContext(): GrovioContextType {
  const context = useContext(GrovioContext);
  if (context === undefined) {
    throw new Error("useGrovioContext must be used within a GrovioProvider");
  }
  return context;
}
