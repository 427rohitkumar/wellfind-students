import { redirect } from "next/navigation";

export default function StudentNotesRedirectPage() {
  redirect("/dashboard/courses");
}
