import type { MetadataRoute } from "next";

const baseUrl = (process.env.APP_ORIGIN || "https://lifebank-one.vercel.app").replace(/\/$/, "");

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${baseUrl}/`, lastModified, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/search`, lastModified, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/requests`, lastModified, changeFrequency: "hourly", priority: 0.8 },
    { url: `${baseUrl}/safety`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/register`, lastModified, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/login`, lastModified, changeFrequency: "monthly", priority: 0.3 },
  ];
}
