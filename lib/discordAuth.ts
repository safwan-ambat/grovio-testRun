const getDiscordAuthUrl = (state?: string) => {
  const clientId = process.env.NEXT_PUBLIC_DISCORD_CLIENT_ID;
  const redirectUri = process.env.NEXT_PUBLIC_DISCORD_REDIRECT_URI;
  if (!clientId || !redirectUri) {
    return null;
  }
  // const scope = "identify+guilds+gdm.join+email+connections+bot"
  const scope = "guilds+email+identify+bot";
  const permissions = "8";
  console.log("Inside--------------------------------000000000");

  // Include state parameter if provided
  const stateParam = state ? `&state=${encodeURIComponent(state)}` : "";

  // return `https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=${permissions}&response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&integration_type=0&scope=${scope}`old work
  return `https://discord.com/oauth2/authorize?client_id=${clientId}&permissions=${permissions}&response_type=code&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&integration_type=0&scope=${scope}${stateParam}`;
};

export default getDiscordAuthUrl;
