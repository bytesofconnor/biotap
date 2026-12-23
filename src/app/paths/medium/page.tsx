import { redirect } from "next/navigation";

export default function PathsMediumRedirect() {
  redirect("/paths?tier=medium");
}
