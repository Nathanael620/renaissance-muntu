import { translateContent } from "../../i18n/translateContent";
import { useEffect, useId, useState } from "react";
import { Heart, Menu, X } from "lucide-react";
import logo from "../../assets/hero.png";
import { brand, navLinks } from "../../data/siteData";
import { useScrollPosition } from "../../hooks/useScrollPosition";
import { cn } from "../../utils/cn";
import SupportButton from "../support/SupportButton";
import { requestContactModal } from "../ContactModal/contactModalEvents";
import LanguageSwitcher from "./LanguageSwitcher";
import { localizedPath, navigateToPath, resolveRoute } from "../../routing/routes";

/**
 * Navbar — maquette2 desktop (overlay hero) + mobile (barre blanche + menu).
 * Sticky selon DCFT §9.1.
 */
export default function Navbar() {
  const scrolled = useScrollPosition(40);
  const [open, setOpen] = useState(false);
  const [pathname, setPathname] = useState(window.location.pathname);
  const menuId = useId();
  const currentRoute = resolveRoute(pathname);
  const isSupportPage = currentRoute.name === "support";
  /* Pages de consultation d'un ouvrage : navbar à fond constant comme sur /soutenir. */
  const isConsultationPage = currentRoute.name === "book";
  const isDonorAccessPage = currentRoute.name === "donorAccess";

  useEffect(() => {
    const onRouteChange = () => setPathname(window.location.pathname);
    window.addEventListener("routechange", onRouteChange);
    window.addEventListener("popstate", onRouteChange);
    return () => {
      window.removeEventListener("routechange", onRouteChange);
      window.removeEventListener("popstate", onRouteChange);
    };
  }, []);

  /* Ferme le menu mobile au resize ≥ 1024px */
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* Bloque le scroll body quand le drawer est ouvert */
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-colors duration-300",
        /* Mobile : fond blanc solide (maquette) */
        "bg-white lg:bg-transparent",
        /* Desktop scroll : fond vert semi-opaque pour lisibilité */
        (scrolled || isSupportPage || isConsultationPage || isDonorAccessPage) &&
          "lg:bg-vert/90 lg:backdrop-blur-sm lg:shadow-md",
      )}
    >
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-2.5 md:px-6 lg:gap-2 lg:px-3 lg:py-3 xl:gap-3 xl:px-8">
        {/* ——— Logo ——— */}
        <a
          href={localizedPath("/")}
          onClick={(event) => {
            event.preventDefault();
            navigateToPath("/");
          }}
          className="flex w-28 shrink-0 items-center transition-opacity hover:opacity-90 sm:w-36 lg:w-40 xl:w-44"
          aria-label={translateContent(brand.name)}
        >
          <img
            src={logo}
            alt={translateContent(brand.name)}
            className="h-auto w-full object-contain"
          />
        </a>

        {/* ——— Liens desktop (≥ 1024px) ——— */}
        <nav
          className="hidden min-w-0 flex-1 items-center justify-center lg:flex"
          aria-label={translateContent("Navigation principale")}
        >
          <ul className="flex flex-nowrap items-center justify-center gap-x-1 xl:gap-x-3 2xl:gap-x-5">
            {navLinks.map((link) => (
              <li key={link.href} className="shrink-0">
                <a
                  href={localizedPath(link.href)}
                  onClick={(event) => {
                    if (link.label === "CONTACT") {
                      event.preventDefault();
                      requestContactModal();
                      return;
                    }
                    if (link.href.startsWith("/")) {
                      event.preventDefault();
                      navigateToPath(link.href);
                    }
                  }}
                  className={cn(
                    "inline-block shrink-0 whitespace-nowrap font-sans text-[10px] font-medium uppercase tracking-normal text-white xl:text-[11px] xl:tracking-[0.08em]",
                    "border-b-2 border-transparent pb-0.5 transition-colors duration-200",
                    "hover:border-or hover:text-or-clair",
                    link.label === "ACCUEIL" && "border-or",
                  )}
                >
                  {translateContent(link.label)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* ——— CTA + burger ——— */}
        <div className="flex items-center gap-2 md:gap-3">
          <LanguageSwitcher />
          <SupportButton
            className={cn(
              "btn-or hidden items-center gap-2 rounded-full px-4 py-2 font-sans text-[11px] font-semibold uppercase tracking-wide shadow-md sm:inline-flex",
              "md:px-5 md:text-xs lg:px-3 lg:text-[10px] 2xl:px-5 2xl:text-xs",
            )}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/80">
              <Heart className="h-3 w-3 fill-white text-white" aria-hidden />
            </span>
            <span className="hidden xl:inline">{translateContent("Soutenir la vision")}</span>
            <span className="xl:hidden">{translateContent("Soutenir la vision")}</span>
          </SupportButton>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-anthracite transition-colors hover:bg-creme lg:hidden"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={translateContent(open ? "Fermer le menu" : "Ouvrir le menu")}
            onClick={() => setOpen((v) => !v)}
          >
            {translateContent(open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />)}
          </button>
        </div>
      </div>

      {/* ——— Menu mobile / tablette ——— */}
      <div
        id={menuId}
        className={cn(
          "lg:hidden overflow-hidden border-t border-or/20 bg-white transition-[max-height,opacity] duration-300 ease-out",
          open ? "max-h-[100dvh] opacity-100" : "max-h-0 opacity-0",
        )}
      >
        <nav aria-label={translateContent("Navigation mobile")} className="px-4 py-4">
          <ul className="flex flex-col gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={localizedPath(link.href)}
                  onClick={(event) => {
                    if (link.label === "CONTACT") {
                      event.preventDefault();
                      requestContactModal();
                      setOpen(false);
                      return;
                    }
                    if (link.href.startsWith("/")) {
                      event.preventDefault();
                      navigateToPath(link.href);
                    }
                    setOpen(false);
                  }}
                  className="block rounded-md px-3 py-3 font-sans text-sm font-medium uppercase tracking-wide text-vert transition-colors hover:bg-creme hover:text-or"
                >
                  {translateContent(link.label)}
                </a>
              </li>
            ))}
          </ul>
          <SupportButton
            className="btn-or mt-4 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 font-sans text-xs font-semibold uppercase tracking-wide"
            onClick={() => setOpen(false)}
          >
            <Heart className="h-4 w-4 fill-white text-white" aria-hidden />
            {translateContent("Soutenir la vision ")}</SupportButton>
        </nav>
      </div>
    </header>
  );
}
