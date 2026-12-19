import { Button, IconButton } from "@mui/material";
import { HistoryOutlined } from "@mui/icons-material";
import { Link } from "react-router-dom";
import { useMobile } from "../../services/hooks/hooks";
import { HistoryItem, historyPath } from "../../services/itemHistory";
import { texts } from "./texts";

interface HistoryLinkProps {
  item: HistoryItem;
  id: string;
}

// The way from the page of an artist, an album or a song to all its listens,
// an icon alone on a phone
export default function HistoryLink({ item, id }: HistoryLinkProps) {
  const [isMobile] = useMobile();
  const label = texts().allListens;
  const to = historyPath(item, id);

  if (isMobile) {
    return (
      <IconButton component={Link} to={to} size="small" aria-label={label}>
        <HistoryOutlined fontSize="small" />
      </IconButton>
    );
  }
  return (
    <Button
      component={Link}
      to={to}
      size="small"
      startIcon={<HistoryOutlined fontSize="small" />}
      sx={{ flexShrink: 0 }}>
      {label}
    </Button>
  );
}
