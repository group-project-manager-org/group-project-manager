import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// API routes check auth themselves so they can answer with JSON 401 (and the cron route uses its own secret).
const isPublicRoute = createRouteMatcher(["/welcome", "/how-it-works", "/sign-in(.*)", "/sign-up(.*)", "/api(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  const { userId } = await auth();

  // Signed-in people skip the welcome page.
  if (userId && request.nextUrl.pathname === "/welcome") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Signed-out visitors (and link-preview bots) get the welcome page instead of a 404 from auth.protect().
  if (!userId && !isPublicRoute(request)) {
    return NextResponse.redirect(new URL("/welcome", request.url));
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
