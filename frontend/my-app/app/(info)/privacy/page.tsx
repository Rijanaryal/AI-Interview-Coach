import { Policy } from "@/components/Policy";

export const metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <Policy title="Privacy policy" sections={[
    ["Account and sign-in", "We store your name, email address, a password hash, and account timestamps. We use them to sign you in, display your profile, and manage account recovery. Your browser stores a session token in local storage. Logging out clears it."],
    ["Interview practice", "We store session details, questions, answers, scores, and generated feedback so you can return to your interviews and track progress."],
    ["AI processing", "When you generate questions or request an evaluation, relevant role details, questions, or answers may be sent to the configured AI provider, such as Google Gemini or OpenAI. The provider processes that information under its own policies. Avoid including sensitive or confidential information."],
    ["Feedback and reports", "We save the message, submission type, reference number, time, and any contact email you provide so we can review the issue and follow up. These messages are stored separately and remain after account deletion. To request removal, send a report with the reference number."],
    ["Service operation", "The service uses IP addresses to limit repeated requests. Server logs can include request paths, request identifiers, response status, and timing to help diagnose errors."],
    ["Your choices", "You can change your name and password in Settings, delete individual interviews, or delete your account and saved interview data. For other privacy requests, use the report form and include an email address if you want a reply."],
  ]} />;
}
