"use client";
import { useState, useEffect } from "react";
import { SignInButton, useProfile, useSignIn, QRCode } from "@farcaster/auth-kit";
import "@farcaster/auth-kit/styles.css";
import { useAuth } from "@clerk/nextjs";

interface Cast {
  hash: string;
  text: string;
  timestamp: string;
  author: {
    username: string;
    display_name: string;
    fid: number;
  };
  reactions: {
    likes_count: number;
    recasts_count: number;
    replies_count: number;
  };
}

interface FarcasterConnection {
  fid: number;
  username: string;
  displayName: string;
  bio: string;
  pfpUrl: string;
  custodyAddress: string;
  followerCount: number;
  followingCount: number;
  verifiedAddresses: {
    ethAddresses: string[];
    solAddresses: string[];
  };
}

const FarcasterPage: React.FC = () => {
  const [fid, setFid] = useState<number | null>(null);
  const [casts, setCasts] = useState<Cast[]>([]);
  const [isLoadingCasts, setIsLoadingCasts] = useState(false);
  const [castsError, setCastsError] = useState<string | null>(null);
  const [existingConnection, setExistingConnection] = useState<FarcasterConnection | null>(null);
  const [isLoadingConnection, setIsLoadingConnection] = useState(true);
  const [isSavingConnection, setIsSavingConnection] = useState(false);
  const { isAuthenticated, profile } = useProfile();
  const { orgId, isLoaded: authLoaded } = useAuth();
  
  const { 
    signIn, 
    url, 
    data, 
    isSuccess, 
    isError, 
    error 
  } = useSignIn({
    onSuccess: ({ fid, username }) => {
      console.log("Sign in success:", { fid, username });
      if (fid) {
        setFid(fid);
        saveFarcasterConnection(fid, username || "");
        fetchUserCasts(fid);
      }
    },
    onError: (error) => {
      console.error("Sign in error:", error);
    }
  });

  // Check for existing Farcaster connection
  const checkExistingConnection = async () => {
    if (!orgId || !authLoaded) return;
    
    setIsLoadingConnection(true);
    try {
      const response = await fetch('/api/farcaster/connection');
      const data = await response.json();
      
      if (data.success && data.hasConnection) {
        setExistingConnection(data.connection);
        setFid(data.connection.fid);
        // Auto-load casts for existing connection
        fetchUserCasts(data.connection.fid);
        console.log("Found existing Farcaster connection:", data.connection);
      } else {
        setExistingConnection(null);
        console.log("No existing Farcaster connection found");
      }
    } catch (error) {
      console.error("Error checking existing connection:", error);
      setExistingConnection(null);
    } finally {
      setIsLoadingConnection(false);
    }
  };

  // Save Farcaster connection data
  const saveFarcasterConnection = async (userFid: number, username: string) => {
    if (!orgId) return;
    
    setIsSavingConnection(true);
    try {
      // First, fetch the complete profile data from Neynar
      console.log("Fetching complete profile data for FID:", userFid);
      const profileResponse = await fetch(`/api/farcaster/profile?fid=${userFid}`);
      
      let connectionData = {
        fid: userFid,
        username: username,
        displayName: "",
        bio: "",
        pfpUrl: "",
        custodyAddress: "",
        verifiedAddresses: { ethAddresses: [], solAddresses: [] },
        followerCount: 0,
        followingCount: 0,
      };

      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        if (profileData.success && profileData.profile) {
          connectionData = {
            ...connectionData,
            ...profileData.profile,
          };
          console.log("Complete profile data fetched:", profileData.profile);
        } else {
          console.warn("Failed to fetch complete profile, using basic data");
        }
      } else {
        console.warn("Profile API call failed, using basic data");
      }

      const response = await fetch('/api/farcaster/connection', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(connectionData),
      });

      const data = await response.json();
      
      if (data.success) {
        console.log("Farcaster connection saved successfully with complete data");
        setExistingConnection(connectionData);
      } else {
        console.error("Failed to save Farcaster connection:", data.error);
      }
    } catch (error) {
      console.error("Error saving Farcaster connection:", error);
    } finally {
      setIsSavingConnection(false);
    }
  };

  // Check for existing connection when component mounts
  useEffect(() => {
    if (authLoaded && orgId) {
      checkExistingConnection();
    }
  }, [authLoaded, orgId]);

  // Function to fetch user casts using API route
  const fetchUserCasts = async (userFid: number) => {
    setIsLoadingCasts(true);
    setCastsError(null);
    
    try {
      console.log("Fetching casts for FID:", userFid);
      
      // Call our API route to fetch user casts
      const response = await fetch(`/api/farcaster/casts?fid=${userFid}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("API response:", data);
      
      if (data.success && data.casts) {
        setCasts(data.casts);
        console.log("Casts loaded:", data.casts.length);
      } else {
        setCasts([]);
        if (data.error) {
          throw new Error(data.error);
        }
      }
    } catch (error) {
      console.error("Error fetching casts:", error);
      setCastsError(error instanceof Error ? error.message : "Failed to fetch casts");
      setCasts([]);
    } finally {
      setIsLoadingCasts(false);
    }
  };

  // Debug logging
  useEffect(() => {
    console.log("Component state:", { 
      isAuthenticated, 
      url, 
      isError, 
      error, 
      data,
      profile,
      castsCount: casts.length,
      isLoadingCasts,
      castsError
    });
  }, [isAuthenticated, url, isError, error, data, profile, casts, isLoadingCasts, castsError]);

  return (
    <div className="min-h-screen bg-background text-foreground pt-6 pb-[40px]">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="pb-4">
          <h1 className="text-3xl font-bold tracking-tight">Farcaster Integration</h1>
          <p className="text-muted-foreground mt-2">
            {existingConnection 
              ? `Connected as @${existingConnection.username}` 
              : "Connect your Farcaster account to get started"
            }
          </p>
        </div>

        {/* Loading State */}
        {isLoadingConnection ? (
          <div className="bg-card rounded-lg border p-6">
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <span className="ml-2 text-muted-foreground">Checking existing connection...</span>
            </div>
          </div>
        ) : (
          <div className="bg-card rounded-lg border p-6 space-y-6">
            <div className="flex flex-col items-center space-y-4">
              {/* Show existing connection or new connection flow */}
              {existingConnection ? (
                <div className="text-center space-y-4 w-full">
                  <h2 className="text-xl font-semibold text-green-600 dark:text-green-400">
                    Farcaster Connected!
                  </h2>
                  
                  {/* Display existing connection info */}
                  <div className="bg-muted rounded-lg p-4 space-y-3 text-left max-w-lg mx-auto">
                    <h3 className="font-semibold text-center">Account Information</h3>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">FID:</span>
                      <span className="font-medium">{existingConnection.fid}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Username:</span>
                      <span className="font-medium">@{existingConnection.username}</span>
                    </div>
                    {existingConnection.displayName && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Display Name:</span>
                        <span className="font-medium">{existingConnection.displayName}</span>
                      </div>
                    )}
                    {existingConnection.bio && (
                      <div className="space-y-1">
                        <span className="text-muted-foreground">Bio:</span>
                        <p className="text-sm bg-background rounded p-2">{existingConnection.bio}</p>
                      </div>
                    )}
                    {existingConnection.custodyAddress && (
                      <div className="space-y-1">
                        <span className="text-muted-foreground">Custody Address:</span>
                        <p className="text-xs font-mono bg-background rounded p-2 break-all">
                          {existingConnection.custodyAddress}
                        </p>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Followers:</span>
                      <span className="font-medium">{existingConnection.followerCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Following:</span>
                      <span className="font-medium">{existingConnection.followingCount}</span>
                    </div>
                    {existingConnection.verifiedAddresses && 
                     (existingConnection.verifiedAddresses.ethAddresses.length > 0 || 
                      existingConnection.verifiedAddresses.solAddresses.length > 0) && (
                      <div className="space-y-2">
                        <span className="text-muted-foreground">Verified Addresses:</span>
                        {existingConnection.verifiedAddresses.ethAddresses.length > 0 && (
                          <div>
                            <p className="text-xs text-muted-foreground">Ethereum:</p>
                            {existingConnection.verifiedAddresses.ethAddresses.map((addr, idx) => (
                              <p key={idx} className="text-xs font-mono bg-background rounded p-1 break-all">
                                {addr}
                              </p>
                            ))}
                          </div>
                        )}
                        {existingConnection.verifiedAddresses.solAddresses.length > 0 && (
                          <div>
                            <p className="text-xs text-muted-foreground">Solana:</p>
                            {existingConnection.verifiedAddresses.solAddresses.map((addr, idx) => (
                              <p key={idx} className="text-xs font-mono bg-background rounded p-1 break-all">
                                {addr}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Disconnect button */}
                  <button
                    onClick={async () => {
                      try {
                        const response = await fetch('/api/farcaster/connection', {
                          method: 'DELETE',
                        });
                        if (response.ok) {
                          setExistingConnection(null);
                          setFid(null);
                          setCasts([]);
                          console.log("Farcaster connection removed");
                        }
                      } catch (error) {
                        console.error("Error removing connection:", error);
                      }
                    }}
                    className="text-sm text-red-600 hover:text-red-700 underline"
                  >
                    Disconnect Farcaster
                  </button>
                </div>
              ) : !isAuthenticated ? (
              <div className="text-center space-y-6">
                <h2 className="text-xl font-semibold">Connect with Farcaster</h2>
                
                <div className="space-y-4">

                  <div>
                    <SignInButton
                      nonce={Math.random().toString(36).substring(2, 15)}
                      onSuccess={({ fid, username }) => {
                        console.log("SignInButton success:", { fid, username });
                        if (fid) {
                          setFid(fid);
                          saveFarcasterConnection(fid, username || "");
                          fetchUserCasts(fid);
                        }
                      }}
                      onError={(error) => {
                        console.error("SignInButton error:", error);
                      }}
                    />
                  </div>
                  
                  {isSavingConnection && (
                    <div className="flex items-center justify-center text-sm text-muted-foreground">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                      Saving connection...
                    </div>
                  )}
                </div>
                
                {url && (
                  <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-sm font-medium mb-2">QR Code Generated:</p>
                    <div className="bg-white p-2 rounded inline-block">
                      <QRCode uri={url} />
                    </div>
                    <p className="text-xs mt-2">
                      <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                        Open in Farcaster app
                      </a>
                    </p>
                  </div>
                )}
                
                {isError && (
                  <p className="text-red-500 text-sm">
                    Error: {error?.message || "Failed to connect"}
                  </p>
                )}
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full">
                  <svg
                    className="w-8 h-8 text-green-600 dark:text-green-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <h2 className="text-xl font-semibold text-green-600 dark:text-green-400">
                  Connected Successfully!
                </h2>
                
                {/* Display FID */}
                <div className="bg-muted rounded-lg p-4 space-y-2">
                  <p className="text-sm text-muted-foreground">Your Farcaster ID:</p>
                  <p className="text-2xl font-bold text-primary">
                    {profile?.fid || data?.fid || fid}
                  </p>
                </div>

                {/* Display additional profile info if available */}
                {profile && (
                  <div className="bg-muted rounded-lg p-4 space-y-3 text-left">
                    <h3 className="font-semibold text-center">Profile Information</h3>
                    {profile.displayName && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Display Name:</span>
                        <span className="font-medium">{profile.displayName}</span>
                      </div>
                    )}
                    {profile.username && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Username:</span>
                        <span className="font-medium">@{profile.username}</span>
                      </div>
                    )}
                    {profile.bio && (
                      <div className="space-y-1">
                        <span className="text-muted-foreground">Bio:</span>
                        <p className="text-sm">{profile.bio}</p>
                      </div>
                    )}
                  </div>
                )}


              </div>
            )}
          </div>
        </div>
        )}

        {/* Display User Casts - Show for both existing connections and new connections */}
        {(existingConnection || fid) && (
          <div className="bg-card rounded-lg border p-6">
            <h3 className="text-xl font-semibold mb-4">Recent Casts</h3>
            
            {isLoadingCasts ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                <span className="ml-2 text-muted-foreground">Loading casts...</span>
              </div>
            ) : castsError ? (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-red-600 dark:text-red-400 text-sm">
                  Error loading casts: {castsError}
                </p>
                <button
                  onClick={() => fid && fetchUserCasts(fid)}
                  className="mt-2 text-sm text-red-600 hover:text-red-700 underline"
                >
                  Retry
                </button>
              </div>
            ) : casts.length > 0 ? (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {casts.map((cast) => (
                  <div key={cast.hash} className="bg-muted rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium">@{cast.author.username}</span>
                        <span className="text-sm text-muted-foreground">
                          {new Date(cast.timestamp).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    
                    {cast.text && (
                      <p className="text-sm leading-relaxed">{cast.text}</p>
                    )}
                    
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <span>❤️ {cast.reactions.likes_count}</span>
                      <span>🔄 {cast.reactions.recasts_count}</span>
                      <span>💬 {cast.reactions.replies_count}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>No casts found for this user.</p>
                <button
                  onClick={() => fid && fetchUserCasts(fid)}
                  className="mt-2 text-sm text-primary hover:underline"
                >
                  Refresh
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default FarcasterPage;
