import path from "node:path";

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // The admin app lives in the parent directory; pin the root so Next does not
  // pick up its proxy.ts and lockfile.
  turbopack: { root: path.resolve(__dirname) },
  serverExternalPackages: [
    "@prisma/client",
    "@prisma/adapter-pg",
    "pg",
    "@node-rs/argon2",
    "nodemailer",
  ],
};

export default nextConfig;
