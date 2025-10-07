"use client";

import * as React from "react";
import { useState, useEffect, useCallback } from "react";
import {
  OrganizationProfile,
  OrganizationSwitcher,
  useUser,
} from "@clerk/nextjs";
import dynamic from "next/dynamic";
import { Button } from "./ui/button";
import Image from "next/image";
import { useGrovioContext } from "@/context/CreateContext";

// Types
interface NavigationItem {
  title: string;
  url: string;
  icon: string;
  iconActive?: string;
}

interface AppSidebarProps {
  className?: string;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  currentPath?: string;
}

// Navigation items with custom SVG icons - removed hardcoded isActive
const navigationItems: NavigationItem[] = [
  {
    title: "Ask Grovio",
    url: "/vio-mode",
    icon: "/images/sidebarIcons/vio.svg",
    iconActive: "/images/sidebarIcons/vio.svg",
  },
  {
    title: "Dashboard",
    url: "/dashboard2",
    icon: "/images/sidebarIcons/dashboard.svg",
    iconActive: "/images/sidebarIcons/dashboard.svg",
  },
  {
    title: "Analytics",
    url: "/analytics",
    icon: "/images/sidebarIcons/analytics.svg",
    iconActive: "/images/sidebarIcons/analytics.svg",
  },
  {
    title: "Growth Ops",
    url: "/executionPrompts",
    icon: "/images/sidebarIcons/insight.svg",
    iconActive: "/images/sidebarIcons/insight.svg",
  },
  {
    title: "Knowledge Base",
    url: "/memory",
    icon: "/images/sidebarIcons/memory.svg",
    iconActive: "/images/sidebarIcons/memory.svg",
  },
  {
    title: "AI Moderation",
    url: "/moderation",
    icon: "/images/sidebarIcons/moderation.svg",
    iconActive: "/images/sidebarIcons/moderation.svg",
  },
  {
    title: "Pricing",
    url: "/pricing",
    icon: "/images/sidebarIcons/settings.svg",
    iconActive: "/images/sidebarIcons/settings.svg",
  },
  {
    title: "Settings",
    url: "/settings",
    icon: "/images/sidebarIcons/settings.svg",
    iconActive: "/images/sidebarIcons/settings.svg",
  },
];

// Initialize CSS custom property immediately on module load
if (typeof document !== "undefined") {
  // Set initial value based on window width and default expanded state
  const initialWidth = window.innerWidth < 1024 ? "0px" : "256px";
  document.documentElement.style.setProperty("--sidebar-width", initialWidth);
}

export function AppSidebar({
  className = "",
  defaultExpanded = false,
  onExpandedChange,
  currentPath: propCurrentPath,
  ...props
}: AppSidebarProps) {
  const UserButtonNoSSR = dynamic(
    () => import("@clerk/nextjs").then((m) => m.UserButton),
    { ssr: false }
  );
  const [hasMounted, setHasMounted] = useState(false);
  useEffect(() => {
    setHasMounted(true);
  }, []);
  // Clerk user hook
  const { user } = useUser();
  const { social: socialData, isLoading: isSocialLoading } = useGrovioContext();

  // Generate unique ID for debugging
  const sidebarId = React.useId();
  const [currentPath, setCurrentPath] = useState(propCurrentPath || "");
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [imageErrors, setImageErrors] = useState<{ [key: string]: boolean }>(
    {}
  );
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);

  console.log("AppSidebar render:", {
    sidebarId,
    isExpanded,
    isMobile,
    currentPath,
  });

  // Initialize mobile state and CSS properties immediately
  useEffect(() => {
    const checkMobile = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);

      // Set CSS custom property immediately
      let newWidth;
      if (mobile) {
        newWidth = "0px";
      } else {
        newWidth = isExpanded ? "256px" : "64px";
      }

      document.documentElement.style.setProperty("--sidebar-width", newWidth);

      // Mark as initialized to prevent further glitches
      if (!isInitialized) {
        setIsInitialized(true);
      }

      console.log("Initial CSS custom property set:", {
        newWidth,
        isExpanded,
        mobile,
      });
    };

    checkMobile();

    const handleResize = () => checkMobile();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isExpanded, isInitialized]);

  // Update current path from prop when provided
  useEffect(() => {
    if (propCurrentPath !== undefined) {
      console.log(
        "AppSidebar: Updating currentPath from prop:",
        propCurrentPath
      );
      setCurrentPath(propCurrentPath);
    }
  }, [propCurrentPath]);

  // Update current path from window location (fallback when no prop provided)
  useEffect(() => {
    if (propCurrentPath !== undefined) return;

    const updatePath = () => {
      if (typeof window !== "undefined") {
        setCurrentPath(window.location.pathname);
      }
    };

    updatePath();

    const handlePopState = () => updatePath();
    const handleFocus = () => updatePath();

    window.addEventListener("popstate", handlePopState);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("focus", handleFocus);
    };
  }, [propCurrentPath]);

  // Update CSS custom property for sidebar width - only after initialization
  useEffect(() => {
    if (!isInitialized) return; // Prevent updates before initialization

    if (typeof document !== "undefined") {
      // Set the CSS custom property based on current state
      let newWidth;
      if (isMobile) {
        // On mobile, main content should not have margin as sidebar overlays
        newWidth = "0px";
      } else {
        // On desktop, adjust margin based on expanded state
        newWidth = isExpanded ? "256px" : "64px";
      }

      document.documentElement.style.setProperty("--sidebar-width", newWidth);

      // Debug logging
      console.log("CSS custom property updated:", {
        newWidth,
        isExpanded,
        isMobile,
      });
    }
  }, [isExpanded, isMobile, isInitialized]);

  // Handle expanded state changes with debugging
  const handleExpandedChange = useCallback(
    (expanded: boolean) => {
      console.log("Sidebar state changing:", {
        expanded,
        isMobile,
        currentPath,
        windowWidth:
          typeof window !== "undefined" ? window.innerWidth : "unknown",
      });
      setIsExpanded(expanded);
      onExpandedChange?.(expanded);
    },
    [onExpandedChange, isMobile, currentPath]
  );

  // Check if current path matches navigation item - fixed to only use URL matching
  const isCurrentPath = useCallback(
    (item: NavigationItem) => {
      // Handle root path vs dashboard
      if (currentPath === "/" && item.url === "/dashboard") {
        return true;
      }
      // Regular path matching
      const isActive = currentPath === item.url;
      console.log(
        `AppSidebar: Checking ${item.title} - currentPath: "${currentPath}", item.url: "${item.url}", isActive: ${isActive}`
      );
      return isActive;
    },
    [currentPath]
  );

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("Toggle clicked:", { isExpanded, isMobile });
    handleExpandedChange(!isExpanded);
  };

  const handleImageError = (imageName: string) => {
    setImageErrors((prev) => ({ ...prev, [imageName]: true }));
  };

  const toggleUserDropdown = () => {
    setShowUserDropdown(!showUserDropdown);
  };

  // Debug effect to monitor state changes
  useEffect(() => {
    console.log("Sidebar state updated:", {
      isExpanded,
      isMobile,
      currentPath,
      isInitialized,
      windowWidth:
        typeof window !== "undefined" ? window.innerWidth : "unknown",
      timestamp: new Date().toISOString(),
    });
  }, [isExpanded, isMobile, currentPath, isInitialized]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setShowUserDropdown(false);
    if (showUserDropdown) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [showUserDropdown]);

  // MOBILE ONLY: Close sidebar when clicking outside - with strict mobile-only checks
  useEffect(() => {
    if (!isMobile) return; // Exit early if not mobile

    const handleMobileClose = (e: Event) => {
      // Triple check: state, window width, and touch capability
      if (
        isMobile &&
        window.innerWidth < 1024 &&
        "ontouchstart" in window &&
        isExpanded
      ) {
        const target = e.target as HTMLElement;
        if (!target.closest("aside")) {
          console.log("Mobile outside click detected, closing sidebar");
          setIsExpanded(false);
        }
      }
    };

    if (isExpanded) {
      document.addEventListener("click", handleMobileClose);
      return () => document.removeEventListener("click", handleMobileClose);
    }
  }, [isMobile, isExpanded]);

  // MOBILE ONLY: Navigation click handler with strict checks
  const handleNavClick = (e: React.MouseEvent, itemTitle: string) => {
    console.log("Navigation clicked:", {
      itemTitle,
      isMobile,
      windowWidth: window.innerWidth,
      hasTouch: "ontouchstart" in window,
      currentExpanded: isExpanded,
    });

    // Only close on mobile with strict checks
    if (isMobile && window.innerWidth < 1024 && "ontouchstart" in window) {
      console.log("Mobile navigation click, closing sidebar");
      setIsExpanded(false);
    } else {
      console.log("Desktop navigation click, keeping sidebar open");
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay - only show on actual mobile devices */}
      {isMobile && isExpanded && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
          onClick={() => {
            console.log("Mobile backdrop clicked");
            setIsExpanded(false);
          }}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen flex flex-col transition-all duration-200 ease-out 
          ${isExpanded ? "w-64" : "w-16"}
          ${
            isExpanded
              ? "bg-background dark:bg-[#202222]"
              : "bg-white dark:bg-background"
          }
          ${
            isMobile
              ? isExpanded
                ? "translate-x-0"
                : "-translate-x-full lg:translate-x-0"
              : "translate-x-0"
          } ${className}`}
        style={{
          // Ensure consistent positioning to prevent layering issues
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 50,
        }}
        aria-label="Main navigation"
        data-sidebar-id={sidebarId}
        data-expanded={isExpanded}
        data-mobile={isMobile}
        {...props}
      >
        {/* Header */}
        <div className="">
          <div className="flex items-center justify-between px-4 py-3">
            {/* Logo */}
            <a href="/">
              <div
                className={`flex items-center gap-2 transition-opacity duration-150 ${
                  isExpanded ? "opacity-100" : "opacity-0 pointer-events-none"
                }`}
                aria-label="Application logo"
              >
                {!imageErrors.logoIcon && (
                  <img
                    src="/images/logoIcon.webp"
                    alt="Logo"
                    className="h-6 w-auto"
                    onError={() => handleImageError("logoIcon")}
                  />
                )}
                {!imageErrors.logoText && (
                  <img
                    src="/images/logoTextWhite.webp"
                    alt="Logo Text"
                    className="h-6 w-auto"
                    onError={() => handleImageError("logoText")}
                  />
                )}
              </div>
            </a>

            {/* Toggle Button */}
            <div className={isExpanded ? "" : "mx-auto"}>
              <Button
                variant="ghost"
                className="h-8 w-12 -ml-4 p-3 flex items-center justify-center rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-[#2D2F2F]/50 transition-colors duration-150"
                onClick={handleToggle}
                aria-label={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
                aria-expanded={isExpanded}
              >
                <Image
                  width={20}
                  height={20}
                  src="/images/sidebarIcons/sidebar.svg"
                  alt=""
                  className="transition-transform duration-150"
                  style={{
                    transform: isExpanded ? "rotate(0deg)" : "rotate(180deg)",
                  }}
                  onError={() => handleImageError("sidebar")}
                />
              </Button>
            </div>
          </div>
        </div>

        {/* Navigation - Takes up available space */}
        <nav
          className="flex-1 px-2 py-4 space-y-1 overflow-y-auto "
          aria-label="Main navigation"
        >
          {navigationItems.map((item) => {
            const isActive = isCurrentPath(item);
            const iconSrc =
              isActive && item.iconActive ? item.iconActive : item.icon;
            const iconKey = `nav-${item.title.toLowerCase().replace(" ", "-")}`;

            return (
              <a
                key={item.title}
                href={item.url}
                className={`group  flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-150 ${
                  isActive
                    ? "bg-gray-100 text-gray-900 dark:bg-[#353737] dark:text-white"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-[#2D2F2F]/50 dark:hover:text-white"
                }`}
                title={!isExpanded ? item.title : undefined}
                aria-current={isActive ? "page" : undefined}
                onClick={(e) => handleNavClick(e, item.title)}
              >
                {!imageErrors[iconKey] ? (
                  <img
                    src={iconSrc}
                    alt=""
                    className="h-5 w-5 flex-shrink-0"
                    onError={() => handleImageError(iconKey)}
                    aria-hidden="true"
                  />
                ) : (
                  <div
                    className="h-5 w-5 flex-shrink-0 bg-gray-300 dark:bg-gray-600 rounded"
                    aria-hidden="true"
                  />
                )}
                <span
                  className={`ml-3 transition-opacity duration-150 ${
                    isExpanded ? "opacity-100" : "opacity-0 absolute"
                  }`}
                >
                  {item.title}
                </span>
                {!isExpanded && <span className="sr-only">{item.title}</span>}
              </a>
            );
          })}
        </nav>

        {/* User Section with Clerk Integration */}
        <div className="border-t border-gray-200 dark:border-gray-800">
          <div className="p-2 relative">
            {isExpanded ? (
              <div className="space-y-2">
                <OrganizationSwitcher
                  appearance={{
                    elements: {
                      organizationSwitcherTrigger:
                        "flex items-center w-full px-3 py-2 text-sm font-medium rounded-md transition-colors duration-150 text-gray-600 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-[#2D2F2F]/50 dark:hover:text-white",
                      organizationSwitcherTriggerIcon:
                        "h-5 w-5 text-gray-500 dark:text-gray-400",
                      organizationSwitcherPopoverCard:
                        "bg-white dark:bg-[#202222] border border-gray-200 dark:border-gray-800",
                      organizationSwitcherPopoverActionButton:
                        "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#2D2F2F]/50",
                      organizationSwitcherPopoverActionButtonText:
                        "text-sm font-medium",
                      organizationSwitcherPopoverFooter:
                        "border-t border-gray-200 dark:border-gray-800",
                    },
                  }}
                />
                {hasMounted && user && (
                  <div className="flex items-center px-3 py-2">
                    <div className="flex-shrink-0">
                      <UserButtonNoSSR
                        appearance={{
                          elements: {
                            avatarBox: "h-8 w-8",
                            userButtonPopoverCard:
                              "bg-white dark:bg-[#202222] border border-gray-200 dark:border-gray-800",
                            userButtonPopoverActionButton:
                              "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#2D2F2F]/50",
                            userButtonPopoverActionButtonText:
                              "text-sm font-medium",
                            userButtonPopoverFooter:
                              "border-t border-gray-200 dark:border-gray-800",
                          },
                        }}
                      />
                    </div>
                    <div className="ml-3 flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {user.firstName || user.emailAddresses[0]?.emailAddress}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {user.emailAddresses[0]?.emailAddress}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center space-y-2">
                {hasMounted && user && (
                  <UserButtonNoSSR
                    appearance={{
                      elements: {
                        avatarBox: "h-8 w-8",
                        userButtonPopoverCard:
                          "bg-white dark:bg-[#202222] border border-gray-200 dark:border-gray-800",
                        userButtonPopoverActionButton:
                          "text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-[#2D2F2F]/50",
                        userButtonPopoverActionButtonText:
                          "text-sm font-medium",
                        userButtonPopoverFooter:
                          "border-t border-gray-200 dark:border-gray-800",
                      },
                    }}
                  />
                )}
                <div className="relative">
                  <button
                    onClick={() => setIsExpanded(true)}
                    className="flex items-center justify-center w-10 h-10 rounded-md text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-[#2D2F2F]/50 transition-colors duration-150"
                    title="Switch Organization"
                    aria-label="Switch Organization"
                  >
                    <svg
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
