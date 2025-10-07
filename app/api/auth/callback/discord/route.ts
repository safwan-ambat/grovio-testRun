import { auth } from "@clerk/nextjs/server";
import axios from "axios";
import { handleSocialAction } from "@/action/social";
import { NextRequest } from "next/server";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";

export async function GET(req: NextRequest): Promise<Response> {
  const { sessionClaims, userId, orgId } = await auth();
  // Type safety for sessionClaims and publicMetadata
  const userEmail = (sessionClaims?.publicMetadata as { email?: string })
    ?.email;
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const oauthError = searchParams.get("error");
  const oauthErrorDescription = searchParams.get("error_description");
  console.log("[Discord Callback] Received code:", code);
  console.log("[Discord Callback] Received state:", state);
  console.log("[Discord Callback] Received error:", oauthError);
  console.log("[Discord Callback] Received error_description:", oauthErrorDescription);
  console.log("[Discord Callback] User email:", userEmail);
  console.log("[Discord Callback] User ID:", userId);
  console.log("[Discord Callback] Org ID:", orgId);
  // const prod_url = process.env.NEXT_PUBLIC_PRODUCTION_URL;

  // Gracefully handle user cancel or missing code by redirecting back to onboarding/settings
  if (!code) {
    try {
      let stepFromState: number | null = null;
      let parsedState: any = null;
      if (state) {
        try {
          parsedState = JSON.parse(decodeURIComponent(state));
          if (typeof parsedState.step === "number") {
            stepFromState = parsedState.step;
          }
        } catch (e) {
          console.log("[Discord Callback] Failed to parse state while handling missing code");
        }
      }

      const baseUrl = process.env.DISCORD_CALLBACK_URL;

      // If the source was settings, go back to settings with an error flag
      if (parsedState?.source === "settings") {
        const params = new URLSearchParams({
          discord_connected: "false",
          discord_error: oauthError || "access_denied",
          discord_error_description: oauthErrorDescription || "User cancelled or no code returned",
        });
        const redirectUrl = `${baseUrl}/settings?${params.toString()}`;
        return Response.redirect(redirectUrl, 303);
      }

      // Otherwise, redirect back to onboarding at the original step (default to step 1: Connect Channels)
      const params = new URLSearchParams({
        discord_connected: "false",
        step: String(stepFromState ?? 1),
      });
      if (state) {
        params.set("state_data", encodeURIComponent(state));
      }
      if (oauthError) params.set("discord_error", oauthError);
      if (oauthErrorDescription) params.set("discord_error_description", oauthErrorDescription);

      const redirectUrl = `${baseUrl}/onboarding?${params.toString()}`;
      return Response.redirect(redirectUrl, 303);
    } catch (e) {
      // As a final fallback, redirect to onboarding step 1
      const baseUrl = process.env.DISCORD_CALLBACK_URL || "http://localhost:3000";
      const redirectUrl = `${baseUrl}/onboarding?step=1&discord_connected=false`;
      return Response.redirect(redirectUrl, 303);
    }
  }

  try {
    // Ensure database connection
    await dbConnect();

    const tokenResponse = await axios.post(
      "https://discord.com/api/v10/oauth2/token",
      new URLSearchParams({
        client_id: process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID!,
        client_secret: process.env.NEXT_PUBLIC_DISCORD_CLIENT_SECRET!,
        grant_type: "authorization_code",
        code: code,
        redirect_uri: process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI!,
      }),
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      }
    );
    const { access_token } = tokenResponse.data;
    const serverId = tokenResponse.data?.guild?.id;
    const serverName = tokenResponse.data?.guild?.name;
    console.log("[Discord Callback] Server ID:", serverId);
    // Await if handleSocialAction is async

    const userResponse = await axios.get(
      "https://discord.com/api/v10/users/@me",
      {
        headers: {
          Authorization: `Bearer ${access_token}`,
        },
      }
    );

    const {
      id: discordUserId,
      email: discordEmail,
      global_name: displayName,
      username,
      avatar: pfp,
    } = userResponse.data;

    // Only call handleSocialAction if user is authenticated and has an organization
    if (userId && orgId) {
      try {
        // Check if this is a reconnection from settings
        let isReconnection = false;
        if (state) {
          try {
            const stateData = JSON.parse(decodeURIComponent(state));
            isReconnection = stateData.source === "settings" && stateData.action === "reconnect";
            console.log(`[Discord Callback] Is reconnection: ${isReconnection}`);
          } catch (error) {
            console.log("[Discord Callback] Could not parse state for reconnection check");
          }
        }

        await handleSocialAction(serverId, "discord", serverName, isReconnection);
        console.log(
          "[Discord Callback] Successfully saved social action for user:",
          userId,
          "in org:",
          orgId,
          isReconnection ? "(RECONNECTION)" : "(NEW CONNECTION)"
        );
      } catch (error) {
        console.error("[Discord Callback] Error saving social action:", error);
        // Continue with the flow even if social action fails
      }
    } else {
      console.log(
        "[Discord Callback] User not authenticated or no org, skipping social action. userId:",
        userId,
        "orgId:",
        orgId
      );
    }

    // Default redirect URL
    let redirectUrl = `${process.env.DISCORD_CALLBACK_URL}/dashboard`;

    // Check if we're in the onboarding flow by examining the state
    if (state) {
      try {
        const stateData = JSON.parse(decodeURIComponent(state));
        console.log("[Discord Callback] Parsed state:", stateData);
        console.log("[Discord Callback] Step from state:", stateData.step);

        // If we have a step in the state, redirect back to onboarding
        if (typeof stateData.step === "number") {
          // Add Discord server information to the state
          const enhancedStateData = {
            ...stateData,
            discordServerInfo: {
              serverId,
              serverName,
              connected: true,
            },
          };

          const params = new URLSearchParams({
            discord_connected: "true",
            state_data: encodeURIComponent(JSON.stringify(enhancedStateData)),
            step: stateData.step.toString(), // Pass the step explicitly
          });

          const baseUrl =
            process.env.DISCORD_CALLBACK_URL || "http://localhost:3000";
          // Redirect back to onboarding with the current step
          redirectUrl = `${baseUrl}/onboarding?${params.toString()}`;

          console.log(
            "[Discord Callback] Redirecting to onboarding step:",
            stateData.step
          );
        } else {
          // Check if this is from settings page (reconnection)
          if (stateData.source === "settings") {
            console.log("[Discord Callback] Handling settings reconnection");
            
            if (stateData.action === "reconnect") {
              console.log(`[Discord Callback] Reconnecting to server: ${stateData.serverId}`);
              
              // The handleSocialAction call above should have already set active: true
              // Now redirect back to settings with success message
              const params = new URLSearchParams({
                discord_reconnected: "true",
                server_name: serverName || "Discord Server",
                server_id: serverId || stateData.serverId,
              });

              const baseUrl =
                process.env.DISCORD_CALLBACK_URL || "http://localhost:3000";
              redirectUrl = `${baseUrl}/settings?${params.toString()}`;
            } else {
              // Regular settings connection
              const params = new URLSearchParams({
                discord_connected: "true",
                server_name: serverName || "Discord Server",
              });

              const baseUrl =
                process.env.DISCORD_CALLBACK_URL || "http://localhost:3000";
              redirectUrl = `${baseUrl}/settings?${params.toString()}`;
            }
          } else {
            // If no step in state, but user is onboarding, mark organization as complete
            if (orgId) {
              try {
                // Fix: Use proper Mongoose syntax
                const updatedOrg = await Organization.findOneAndUpdate(
                  { externalOrgId: orgId },
                  { onboardingCompleted: true },
                  { new: true }
                );

                if (updatedOrg) {
                  console.log(
                    "[Discord Callback] Successfully marked onboarding as complete for org:",
                    orgId
                  );
                } else {
                  console.error(
                    "[Discord Callback] Failed to find organization with externalOrgId:",
                    orgId
                  );
                }
              } catch (error) {
                console.error(
                  "[Discord Callback] Error updating organization onboarding status:",
                  error
                );
              }
            } else {
              console.log(
                "[Discord Callback] No orgId available, cannot update onboarding status"
              );
            }

            // Redirect to dashboard
            const params = new URLSearchParams({
              discord_connected: "true",
              state_data: encodeURIComponent(
                JSON.stringify({
                  ...stateData,
                  discordServerInfo: {
                    serverId,
                    serverName,
                    connected: true,
                  },
                })
              ),
            });

            const baseUrl =
              process.env.DISCORD_CALLBACK_URL || "http://localhost:3000";
            redirectUrl = `${baseUrl}/dashboard?${params.toString()}`;
          }
        }

        console.log("[Discord Callback] Redirecting to:", redirectUrl);
      } catch (error) {
        console.error("[Discord Callback] Failed to parse state:", error);
        // If state parsing fails, redirect to dashboard
        redirectUrl = `${process.env.DISCORD_CALLBACK_URL}/dashboard`;
      }
    } else {
      console.log(
        "[Discord Callback] No state provided, redirecting to dashboard"
      );
    }

    return Response.redirect(redirectUrl, 303);
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: "Failed to authenticate" }), {
      status: 500,
    });
  }
}
