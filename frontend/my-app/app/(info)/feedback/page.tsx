import { SupportForm } from "@/components/SupportForm";

export const metadata = { title: "Send feedback" };

export default function Page() {
  return <SupportForm kind="feedback" />;
}
