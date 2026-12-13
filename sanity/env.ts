/**
 * Diamond Dental Group Sanity project. The project ID is public (it is in every image URL). It is pinned on purpose
 * (TTR-3983, as on the Beverly Hills and Ideal sites): a shared or empty NEXT_PUBLIC_SANITY_PROJECT_ID must never point
 * this site at another project or at none. NEXT_PUBLIC_SANITY_DATASET picks another dataset (e.g. staging).
 */
export const projectId = "stnpzvwa";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
export const apiVersion = "2025-02-19";
