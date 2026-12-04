// يقرأ مفاتيح الخريطة وقت التشغيل (بدون الحاجة لإعادة البناء)
export const dynamic = "force-dynamic";

import App from "@/components/App";

export default function Page() {
  return (
    <App
      mapsKey={process.env["NEXT_PUBLIC_GOOGLE_MAPS_API_KEY"] ?? ""}
      mapId={process.env["NEXT_PUBLIC_GOOGLE_MAP_ID"] || "DEMO_MAP_ID"}
    />
  );
}
