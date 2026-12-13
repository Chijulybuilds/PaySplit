import { redirect } from "next/navigation";

export default function RecipientsRedirect() {
  redirect("/wallets?tab=beneficiary");
}
