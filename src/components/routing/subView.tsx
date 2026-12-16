import React, { useContext } from "react";
import { Navigate, useLocation } from "react-router";
import { PageTitle } from "../misc/canonicalLink";
import { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import Stack from "@mui/material/Stack";
import type { StackProps } from "@mui/material";
import NavButton from "../misc/navButton";

type RouteDefProps = {
  path: string;
  exact?: boolean;
  title: string | ((t: TFunction) => string);
  disabled?: boolean;
  children: React.ReactNode;
};
export const RouteDef: React.FunctionComponent<RouteDefProps> = () => {
  throw new Error("Not intended for rendering");
};
type RoutesProps = { children: React.FunctionComponentElement<RouteDefProps>[] };
export const ViewRoutes: React.FunctionComponent<RoutesProps> = () => {
  throw new Error("Not intended for rendering");
};
const Context = React.createContext<RouteDefProps[]>([]);

export const ViewBase = React.createContext("");
function useBase() {
  const base = useContext(ViewBase);
  const { pathname } = useLocation();
  return base || "/" + pathname.split("/")[1];
}

export function NavButtons({
  replace = false,
  keepState = false,
  withQueryString = false,
  sx = {} as StackProps["sx"],
}) {
  const { t } = useTranslation("navButtons");
  const routes = useContext(Context);
  const loc = useLocation();
  const urlBase = useBase();
  return (
    <Stack direction="row" spacing={0} sx={{ flexWrap: "wrap", mb: 2, ...sx }}>
      {routes
        .filter((x) => !x.disabled)
        .map((route) => (
          <NavButton
            key={route.path}
            href={`${urlBase}/${route.path}${withQueryString ? loc.search : ""}`}
            state={keepState ? loc.state : undefined}
            replace={replace}
            exact={!!route.exact}
            color="info"
            activeProps={{ variant: "contained" }}
            disableElevation
            sx={{ mr: 1 }}
          >
            {typeof route.title === "string" ? t(route.title) : route.title(t)}
          </NavButton>
        ))}
    </Stack>
  );
}

export function ViewSwitch({ mutateTitle = true }: { mutateTitle?: boolean }) {
  const { t } = useTranslation("navButtons");
  const routes = useContext(Context).filter((route) => !route.disabled);
  const base = useBase();
  const loc = useLocation();
  const suffix = loc.pathname
    .slice(base.length)
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
  const route = routes.find(({ path, exact }) => path === suffix || (!exact && suffix.startsWith(path + "/")));
  if (!route) {
    return <Navigate replace state={loc.state} to={{ ...loc, pathname: `${base}/${routes[0].path}` }} />;
  }
  return (
    <ViewBase.Provider value={`${base}/${route.path}`}>
      {mutateTitle && <PageTitle title={typeof route.title === "string" ? t(route.title) : route.title(t)} />}
      {route.children}
    </ViewBase.Provider>
  );
}

export function SimpleRoutedSubViews({
  children,
}: {
  children: [React.FunctionComponentElement<RoutesProps>, ...React.ReactNode[]];
}) {
  return (
    <Context.Provider value={children[0].props.children.map((x) => x.props)}>{children.slice(1)}</Context.Provider>
  );
}
