import { Policy } from "@/components/Policy";

export const metadata = { title: "Terms of use" };

export default function TermsPage() {
  return <Policy title="Terms of use" sections={[
    ["Using Antarवार्ता", "By using this service, you agree to these terms. Use the service for interview preparation and follow the rules of any assessment you take."],
    ["Your account", "Use an email address you control. Keep your login details private, sign out on shared devices, and report any activity you do not recognize."],
    ["Practice material", "Only submit material you have permission to share. Keep confidential employer questions, personal records, and other people’s private information out of your answers. You allow us to process your submissions to provide practice sessions and feedback."],
    ["AI feedback", "Generated questions, scores, and suggestions can contain errors or bias. Check important details and use your own judgment. A practice score cannot predict a hiring decision."],
    ["Fair use", "Do not try to access another person’s account, interfere with the service, bypass usage limits, or submit abusive messages or spam."],
    ["Closing your account", "You can delete your account and saved interviews in Settings. Save anything you want to keep before confirming deletion. Feedback and reports sent through the support forms are stored separately."],
  ]} />;
}
