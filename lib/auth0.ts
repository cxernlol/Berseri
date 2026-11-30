import { Auth0Client } from "@auth0/nextjs-auth0/server";

// Vercel's Auth0 integration exposes its vars with the SANBOX_ prefix.
export const auth0 = new Auth0Client({
  domain: process.env.SANBOX_AUTH0_DOMAIN,
  clientId: process.env.SANBOX_AUTH0_CLIENT_ID,
  clientSecret: process.env.SANBOX_AUTH0_CLIENT_SECRET,
  secret: process.env.SANBOX_AUTH0_SECRET,
});
