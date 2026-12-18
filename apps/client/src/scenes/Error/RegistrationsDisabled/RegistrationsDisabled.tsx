import Text from "../../../components/Text";
import s from "../index.module.css";
import { texts } from "../texts";

export default function RegistrationsDisabled() {
  const t = texts().registrationsDisabled;

  return (
    <div className={s.root}>
      <Text element="h1" size="pagetitle">
        {t.title}
      </Text>
      <Text className={s.explain} size="normal">
        {t.explain}
      </Text>
    </div>
  );
}
