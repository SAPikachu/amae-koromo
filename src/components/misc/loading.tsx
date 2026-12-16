import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";

export default function Loading({ size = "normal" }: { size?: "normal" | "small" }) {
  return (
    <Box sx={{ m: size === "normal" ? 5 : 1, display: "flex", justifyContent: "center" }}>
      <CircularProgress size={size === "normal" ? 40 : 20} />
    </Box>
  );
}
