/** The UI is exported as static files: the Node server (or Vercel/any CDN) only has to serve them. */
const dev = process.argv.includes("--dev") || process.env.CRAZY_DEV === "1";
export default {
  ...(dev ? {} : { output: "export" }),
  reactStrictMode: false,
  images: { unoptimized: true },
  devIndicators: false,
};
