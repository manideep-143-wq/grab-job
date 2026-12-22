import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/student", "/auth/login", "/auth/signup"],
      disallow: ["/api/", "/admin/"],
    },
  };
}
