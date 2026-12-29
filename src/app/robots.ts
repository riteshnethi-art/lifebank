import type { MetadataRoute } from "next";

const baseUrl = (process.env.APP_ORIGIN || "https://lifebank-one.vercel.app").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/dashboard", "/profile", "/admin", "/verify", "/requests/new", "/reset-password", "/forgot-password"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
