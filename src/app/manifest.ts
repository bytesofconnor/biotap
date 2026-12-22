import type { MetadataRoute } from "next";
import { biotapManifest } from "@/lib/pwa";

export default function manifest(): MetadataRoute.Manifest {
  return biotapManifest();
}
