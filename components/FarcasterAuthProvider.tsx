"use client";

import { AuthKitProvider } from "@farcaster/auth-kit";
import type { ReactNode } from "react";

interface FarcasterAuthProviderProps {
  children: ReactNode;
}

export function FarcasterAuthProvider({ children }: FarcasterAuthProviderProps) {
  // Try different configurations for development
  const configs = [
    {
      // Config 1: Standard localhost
      domain: 'localhost:3000',
      siweUri: 'http://localhost:3000',
      rpcUrl: 'https://mainnet.optimism.io',
    }
  ];

  // Get config index from localStorage or default to 1
  const configIndex = typeof window !== 'undefined' 
    ? parseInt(localStorage.getItem('farcaster-config') || '1') 
    : 1;
  
  const config = configs[configIndex] || configs[1];

  // Debug logging
  console.log('Farcaster AuthKit Config (index:', configIndex, '):', config);

  return <AuthKitProvider config={config}>{children}</AuthKitProvider>;
}
