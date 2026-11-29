import { RouterProvider, createRouter } from "@tanstack/solid-router";
import { routeTree } from "./routeTree.gen";

const router = createRouter({
  basepath: import.meta.env.BASE_URL, // GitHub Pagesで公開するため。
  routeTree,
});

declare module "@tanstack/solid-router" {
  interface Register {
    router: typeof router;
  }
}

export function Application() {
  return <RouterProvider router={router} />;
}
