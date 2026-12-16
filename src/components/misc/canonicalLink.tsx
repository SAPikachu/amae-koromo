import { useLayoutEffect } from "react";
import { useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import Conf from "../../utils/conf";

export function PageTitle({ title }: { title: string }) {
  const { t } = useTranslation();
  useLayoutEffect(() => {
    const siteTitle = t(Conf.siteTitle);
    document.title = title ? `${title} | ${siteTitle}` : siteTitle;
    return () => {
      document.title = siteTitle;
    };
  }, [t, title]);
  return null;
}

export default function CanonicalLink() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (link) link.href = `https://${Conf.canonicalDomain}${pathname}`;
  }, [pathname]);
  return <PageTitle title="" />;
}
