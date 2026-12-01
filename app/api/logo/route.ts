import { getCurrentUser } from "@/lib/auth";
import { domainForCompany, iconUrl } from "@/lib/company-logo";

// GET /api/logo?name=Siemens -> redirects to the company's site icon, or 404 so the card shows initials.
export async function GET(request: Request) {
  if (!(await getCurrentUser())) return new Response("Unauthorized", { status: 401 });
  const name = (new URL(request.url).searchParams.get("name") ?? "").slice(0, 120);
  const domain = name ? await domainForCompany(name) : "";
  if (!domain) return new Response("No logo", { status: 404, headers: { "Cache-Control": "private, max-age=86400" } });
  return new Response(null, {
    status: 302,
    headers: { Location: iconUrl(domain), "Cache-Control": "private, max-age=604800" },
  });
}
