import HowContent from "@/components/how-content";
import { EVIDENCE } from "@/lib/evidence";

export const metadata = { title: "How it works · FwdMD" };

export default function HowItWorks() {
  return <HowContent entries={EVIDENCE.length} />;
}
