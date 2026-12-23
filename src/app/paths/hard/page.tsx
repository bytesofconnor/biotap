import { redirect } from "next/navigation";

export default function PathsHardRedirect() {
  redirect("/paths?tier=hard");
}
