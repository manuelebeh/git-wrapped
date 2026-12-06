import { notFound } from "next/navigation";

// Any other path under a locale gets the localized "page not found" (./not-found.tsx), with
// a 404 status, not Next's default page. It reads nothing from the request, so it prerenders.
export default function CatchAll() {
  notFound();
}
