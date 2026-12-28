/** One form for "/services", "/services/" and the home page "/". */
export const pageKey = (path: string) => `/${path.replace(/^\/+|\/+$/g, "")}`;
