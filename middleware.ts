import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Define public routes that don't require authentication
const isPublicRoute = createRouteMatcher([
  "/",
  "/organization-wait-page",
  "/api/webhook/(.*)", // Allow all webhook routes to be public
  "/api/onboarding-status", // Allow onboarding status checks
  "/api/onboarding", // Allow onboarding API
  "/api/debug/(.*)", // Allow debug endpoints for troubleshooting
  "/api/cache-schedule/init", // Allow cache scheduler initialization
  "/test-auth", // Allow test auth page for debugging
]);

// Define routes that are for authenticated users
const isProtectedRoute = createRouteMatcher([
  "/dashboard",
  "/analytics",
  "/insights",
  "/memory",
  "/moderation",
  "/settings",
  "/vio-mode",
  "/onboarding",
]);

export default clerkMiddleware(async (auth, req) => {
  try {
    // Allow trusted internal scheduler requests to bypass auth
    const internalSecret =
      process.env.INTERNAL_SCHEDULER_SECRET || "internal_scheduler_secret_2024";
    const providedSecret = req.headers.get("x-internal-secret");

    if (providedSecret && providedSecret === internalSecret) {
      const requestHeaders = new Headers(req.headers);
      requestHeaders.set("x-internal", "true");
      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    const authObject = await auth();
    const { userId, orgId } = authObject;
    console.log(
      "Middleware - pathname:",
      req.nextUrl.pathname,
      "userId:",
      userId,
      "orgId:",
      orgId
    );
    const { pathname } = req.nextUrl;

    // Create a new headers object with the pathname
    const requestHeaders = new Headers(req.headers);
    requestHeaders.set("x-pathname", pathname);

    // Handle unauthenticated users
    if (!userId) {
      // Allow access to public routes
      if (isPublicRoute(req)) {
        return NextResponse.next({
          request: {
            headers: requestHeaders,
          },
        });
      }
      // Redirect to home for protected routes
      return NextResponse.redirect(new URL("/", req.url));
    }

    // For authenticated users, check if they're on organization-wait-page
    if (pathname === "/organization-wait-page") {
      // Always allow access to the wait page
      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    // Handle authenticated users without organization
    // ONLY redirect to wait page if they're trying to access the home page
    if (userId && !orgId) {
      // Allow access to onboarding without org
      if (pathname === "/onboarding") {
        return NextResponse.next({
          request: {
            headers: requestHeaders,
          },
        });
      }

      // Only redirect from home page to wait page
      if (pathname === "/") {
        return NextResponse.redirect(
          new URL("/organization-wait-page", req.url)
        );
      }

      // For all other routes, allow access and let the client handle org setting
      console.log(
        "User without org accessing protected route, allowing client to handle"
      );
      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    }

    // Handle authenticated users with organization
    if (userId && orgId) {
      // If user is on home page and has both userId and orgId, redirect to dashboard
      if (pathname === "/") {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    // Allow access to all routes for authenticated users
    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
  } catch (error) {
    console.error("Middleware error:", error);
    // On error, allow the request to proceed
    return NextResponse.next();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
