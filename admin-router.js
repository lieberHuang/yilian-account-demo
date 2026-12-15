"use strict";

const app = document.querySelector("#app");
const navigation = [...document.querySelectorAll(".nav-link")];
const breadcrumb = document.querySelector("#current-view-title");
let route;

function routeFromUrl(url) {
  const rep = url.searchParams.get("rep") || "";
  const selected = url.searchParams.get("view");
  const page = !rep && Object.hasOwn(config.titles, selected) ? selected : "representatives";
  return { page, rep };
}

function showAccountView(next, fromNavigation = false) {
  route = next;
  const title = config.titles[next.page];
  const template = document.querySelector(`#view-${next.page}`);
  app.querySelector("dialog[open]")?.close();
  document.body.classList.remove("modal-open");
  app.replaceChildren();
  breadcrumb.textContent = title;
  document.title = `${title} | 医联工作台`;
  for (const link of navigation) {
    if (routeFromUrl(new URL(link.href)).page === next.page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (template) {
    app.append(template.content.cloneNode(true));
    const content = app.firstElementChild;
    mountAccountView(content, { ...config, page: next.page }, next.rep, () => {
      if (!route.rep || !content.isConnected) return;
      route = { page: next.page, rep: "" };
      history.replaceState(route, "", urlForRoute(route));
    });
  } else {
    const content = document.createElement("div");
    app.append(content);
    mountOperations(content, next.page);
  }
  if (fromNavigation) {
    window.scrollTo(0, 0);
    app.querySelector("h1").focus({ preventScroll: true });
  }
}

function urlForRoute({ page, rep }) {
  const url = new URL(location.href);
  url.searchParams.delete("view");
  url.searchParams.delete("rep");
  if (rep) url.searchParams.set("rep", rep);
  else if (page !== "representatives") url.searchParams.set("view", page);
  return url;
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a.nav-link, a.rep-chip");
  if (!link || event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const next = routeFromUrl(new URL(link.href));
  if (route.page === next.page && route.rep === next.rep) return;
  history.pushState(next, "", urlForRoute(next));
  showAccountView(next, true);
});
window.addEventListener("popstate", () => {
  showAccountView(routeFromUrl(new URL(location.href)), true);
});
const initialPage = routeFromUrl(new URL(location.href));
history.replaceState(initialPage, "", location.href);
showAccountView(initialPage);
