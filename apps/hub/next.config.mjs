/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@cosmodrome/contracts",
    "@cosmodrome/audio-engine",
    "@cosmodrome/three-kit",
    "@cosmodrome/os-shell",
  ],
};

export default nextConfig;
