import { index, layout, prefix, type RouteConfig, route } from "@react-router/dev/routes";

export default [
  ...prefix("admin", [
    route("login", "routes/admin/login.tsx"),
    layout("routes/admin/layout.tsx", [
      index("routes/admin/posts.tsx"),
      route("posts/new", "routes/admin/post-new.tsx"),
      route("posts/:id", "routes/admin/post-edit.tsx"),
      route("profile", "routes/admin/profile.tsx"),
      route("publisher", "routes/admin/publisher.tsx"),
    ]),
  ]),
  layout("routes/site.tsx", [
    index("routes/home.tsx"),
    route("work", "routes/work.tsx"),
    route("posts", "routes/posts.tsx"),
    route("posts/:slug", "routes/post.tsx"),
    route("profile", "routes/profile.tsx"),
    route("contact", "routes/contact.tsx"),
    route("legal", "routes/legal.tsx"),
    route("privacy", "routes/privacy.tsx"),
    route("*", "routes/not-found.tsx"),
  ]),
] satisfies RouteConfig;
