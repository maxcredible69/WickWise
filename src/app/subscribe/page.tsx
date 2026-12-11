import { redirect } from "next/navigation";

// Plan choice moved into the app (Billing page and the paywall on Analyze).
export default function SubscribePage() {
  redirect("/billing");
}
