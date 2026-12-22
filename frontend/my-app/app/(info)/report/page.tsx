import { SupportForm } from "@/components/SupportForm";

export const metadata = { title: "Report a problem" };

export default function Page() {
  return <SupportForm kind="report" />;
}
