import type { NextConfig } from "next";
import { parsePublicEnv } from "./src/config/public-env";

parsePublicEnv(process.env);

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
