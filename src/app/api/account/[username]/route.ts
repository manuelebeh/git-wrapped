import { fetchAccount } from "@/lib/github/account";
import { isValidUsername } from "@/lib/username";
import { FIRST_YEAR } from "@/lib/year";

// The first year a login can have a Wrapped for (the landing form's year list):
// /api/account/{username} → { firstYear } or 404. Public data only, from a cached query that
// asks GitHub for the creation date and nothing else.

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/account/[username]">,
) {
  const { username } = await params;
  if (!isValidUsername(username)) {
    return new Response("Not found", { status: 404 });
  }
  const account = await fetchAccount(username);
  if (account.status === "not-found") {
    return new Response("Not found", {
      status: 404,
      headers: { "Cache-Control": "public, max-age=60, s-maxage=60" },
    });
  }
  if (account.status === "error") {
    return new Response("Unavailable", { status: 503 });
  }
  const firstYear = Math.max(
    FIRST_YEAR,
    new Date(account.createdAt).getUTCFullYear(),
  );
  return Response.json(
    { firstYear },
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
