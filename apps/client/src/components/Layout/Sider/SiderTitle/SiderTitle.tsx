import { useContext } from "react";
import { Link } from "react-router-dom";
import Text from "../../../Text";
import { LayoutContext } from "../../LayoutContext";
import s from "./index.module.css";

export default function SiderTitle() {
  const layoutContext = useContext(LayoutContext);

  return (
    <div className={s.root}>
      <Link to="/" onClick={layoutContext.closeDrawer} className={s.brand}>
        <img src="/logo.svg" alt="" width={32} height={32} />
        <Text onDark element="h1" size="big" className={s.wordmark}>
          Music Metrics
        </Text>
      </Link>
    </div>
  );
}
