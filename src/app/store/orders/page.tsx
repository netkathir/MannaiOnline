import { redirect } from "next/navigation";

/** "Track Orders" entry point: signed-in customers see their orders, guests go to sign-in first. */
export default function TrackOrdersRedirect() {
  redirect("/store/account/orders");
}
