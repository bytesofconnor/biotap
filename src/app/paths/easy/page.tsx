import { redirect } from "next/navigation";

export default function PathsEasyRedirect() {
  redirect("/paths?tier=easy");
}
