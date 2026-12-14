export default {
  ...(process.env.SAKA_PORTFOLIO === "1"
    ? {
        output: "export",
        basePath: "/saka",
        env: { NEXT_PUBLIC_SAKA_BASE: "/saka" },
      }
    : {}),
  outputFileTracingRoot: process.cwd(),
  devIndicators: false,
  experimental: { cpus: 2 },
  poweredByHeader: false,
};
