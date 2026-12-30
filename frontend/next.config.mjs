import { networkInterfaces } from 'node:os';

// This computer's own addresses, so a phone on the same WiFi can open the site while you develop. Not used by a build.
const own = Object.entries(networkInterfaces()).flatMap(([name, list]) => (list ?? []).filter((a) => a.family === 'IPv4' && !a.internal).map((a) => ({ name, address: a.address })));
const ownAddresses = own.map((a) => a.address);
if (process.env.NODE_ENV === 'development') {
  // Virtual adapters (WSL, Hyper-V, Docker, VPN) have addresses that a phone cannot reach
  const real = own.filter((a) => !/vethernet|wsl|hyper-v|docker|virtual|vmware|vbox|tailscale|zerotier|vpn|loopback/i.test(a.name));
  for (const { name, address } of real) console.log(`Phone on the same WiFi: http://${address}:3000 (${name})`);
}

/** @type {import('next').NextConfig} */
export default {
  allowedDevOrigins: ownAddresses,
  poweredByHeader: false,
  images: {
    // Only your own Cloudinary images go through the optimiser. It keeps copies,
    // and Amazon does not allow copies of its images, so store images are plain <img> tags.
    remotePatterns: [{ protocol: 'https', hostname: 'res.cloudinary.com' }],
    formats: ['image/avif', 'image/webp']
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          // Stores must be able to see which site a visitor came from
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }
        ]
      },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }
    ];
  }
};
