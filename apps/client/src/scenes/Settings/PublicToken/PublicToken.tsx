import { Button } from "@mui/material";
import { CopyToClipboard } from "react-copy-to-clipboard";
import { useSelector } from "react-redux";
import Text from "../../../components/Text";
import TitleCard from "../../../components/TitleCard";
import { alertMessage } from "../../../services/redux/modules/message/reducer";
import { selectUser } from "../../../services/redux/modules/user/selector";
import {
  deletePublicToken,
  generateNewPublicToken,
} from "../../../services/redux/modules/user/thunk";
import { useAppDispatch } from "../../../services/redux/tools";
import SettingLine from "../SettingLine";
import { texts } from "../texts";
import s from "./index.module.css";

export default function PublicToken() {
  const dispatch = useAppDispatch();
  const user = useSelector(selectUser);
  const location = window.location.origin;
  const t = texts().publicToken;

  const generate = () => {
    dispatch(generateNewPublicToken());
  };

  const deleteToken = () => {
    dispatch(deletePublicToken());
  };

  const onCopy = () => {
    dispatch(alertMessage({ level: "info", message: t.copied }));
  };

  if (!user) {
    return null;
  }

  const link = `${location}/?token=${user.publicToken}`;

  return (
    <TitleCard title={t.title}>
      <Text element="div" className={s.disclaimer} size="normal">
        {t.explain}
      </Text>
      <SettingLine
        left={t.yours}
        right={
          user.publicToken ? (
            <CopyToClipboard text={link} onCopy={onCopy}>
              <div className={s.link}>
                <Text element="div" size="normal">
                  {link}
                </Text>
              </div>
            </CopyToClipboard>
          ) : (
            t.none
          )
        }
      />
      <SettingLine
        left={t.regenerate}
        right={
          <div className={s.row}>
            <Button onClick={generate}>{t.generate}</Button>
            <Button onClick={deleteToken}>{t.delete}</Button>
          </div>
        }
      />
    </TitleCard>
  );
}
