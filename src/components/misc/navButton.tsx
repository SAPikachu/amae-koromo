import Button, { ButtonProps } from "@mui/material/Button";
import { Link, useMatch } from "react-router";

export default function NavButton({
  href,
  active,
  exact = false,
  activeProps,
  replace,
  state,
  ...props
}: Omit<ButtonProps<"a">, "href"> & {
  href: string;
  exact?: boolean;
  active?: boolean;
  activeProps?: ButtonProps<"a">;
  replace?: boolean;
  state?: unknown;
}) {
  const match = useMatch({ path: href.split("?")[0], end: exact });
  const selected = active ?? !!match;
  return (
    <Button
      component={Link}
      to={href}
      state={state}
      replace={replace}
      className={selected ? "active" : undefined}
      aria-current={selected ? "page" : undefined}
      {...props}
      {...(selected ? activeProps : {})}
    />
  );
}
