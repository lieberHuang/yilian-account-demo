"use strict";

const app = document.querySelector("#app");
const navigation = [...document.querySelectorAll(".nav-link")];
const breadcrumb = document.querySelector("#current-view-title");
const defaultPage = "doctors";
let route;

function routeFromUrl(url) {
  const selected = url.searchParams.get("view");
  const rep = url.searchParams.get("rep")?.trim() || "";
  if (rep && (!selected || selected === "relationships" || selected === "representatives")) {
    return { page: "relationships", rep };
  }
  return { page: Object.hasOwn(config.titles, selected) ? selected : defaultPage, rep: "" };
}

function urlForRoute({ page, rep }) {
  const url = new URL(location.href);
  url.searchParams.delete("view");
  url.searchParams.delete("rep");
  if (page !== defaultPage) url.searchParams.set("view", page);
  if (rep) url.searchParams.set("rep", rep);
  return url;
}

function showView(next, fromNavigation = false) {
  route = next;
  const title = config.titles[next.page];
  app.querySelector("dialog[open]")?.close();
  document.body.classList.remove("modal-open");
  app.replaceChildren();
  breadcrumb.textContent = title;
  document.title = `${title} | 医联工作台`;
  for (const link of navigation) {
    if (routeFromUrl(new URL(link.href)).page === next.page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (next.page === defaultPage) {
    app.append(document.querySelector("#view-doctors").content.cloneNode(true));
    mountDoctorView(app.firstElementChild);
  } else {
    const content = document.createElement("div");
    app.append(content);
    mountOperations(content, next.page, next.rep, () => {
      if (!route.rep || !content.isConnected) return;
      route = { ...route, rep: "" };
      history.replaceState(route, "", urlForRoute(route));
    });
  }
  if (fromNavigation) {
    window.scrollTo(0, 0);
    app.querySelector("h1").focus({ preventScroll: true });
  }
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a.nav-link, a.rep-chip");
  if (!link || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const next = routeFromUrl(new URL(link.href));
  if (route.page === next.page && route.rep === next.rep) return;
  history.pushState(next, "", urlForRoute(next));
  showView(next, true);
});
window.addEventListener("popstate", () => {
  showView(routeFromUrl(new URL(location.href)), true);
});
const initialPage = routeFromUrl(new URL(location.href));
history.replaceState(initialPage, "", urlForRoute(initialPage));
showView(initialPage);
