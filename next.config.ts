import type { NextConfig } from "next";

/** Capas enviadas pelo admin ficam no Storage do Supabase (bucket público "capas"). */
const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : null;

const nextConfig: NextConfig = {
  // Upload de capas pelo admin (até 3 MB por imagem).
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
};

export default nextConfig;
