import { Progress } from "@/components/Progress";

export default function Loading() {
  return (
    <div className="route-wait">
      <Progress>กำลังเปิดหน้า…</Progress>
    </div>
  );
}
