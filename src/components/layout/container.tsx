import { ReactNode } from "react";

import MuiContainer from "@mui/material/Container";
import Typography from "@mui/material/Typography";

export const Container = ({ title = undefined, children = undefined as ReactNode }) => (
  <MuiContainer sx={{ my: 5 }}>
    {title && (
      <Typography variant="h2" sx={{ mb: 4 }}>
        {title}
      </Typography>
    )}
    {children}
  </MuiContainer>
);
