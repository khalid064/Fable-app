/** @type {import('next').NextConfig} */
const nextConfig = {
  // FINORA currently uses browser-side features only, so it can be
  // deployed as a static Next.js export on Cloudflare Pages.
  output: "export",
  trailingSlash: true,
};

export default nextConfig;
