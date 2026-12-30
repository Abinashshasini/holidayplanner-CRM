import { redirect } from "next/navigation";

// Cities now live on the same page as their places. This keeps old links working.
export default function CitiesPage() {
  redirect("/places");
}
