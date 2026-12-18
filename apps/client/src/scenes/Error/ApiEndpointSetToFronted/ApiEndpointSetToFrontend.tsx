import Text from "../../../components/Text";
import s from "../index.module.css";
import { getApiEndpoint } from "../../../services/tools";
import { texts } from "../texts";

export default function ApiEndpointSetToFrontend() {
  const t = texts().apiEndpoint;

  return (
    <div className={s.root}>
      <Text element="h1" size="pagetitle">
        {t.title}
      </Text>
      <Text className={s.explain} size="normal">
        {t.reached}
        <p />
        {t.usuallyBefore}&nbsp;<code>API_ENDPOINT</code>&nbsp;
        {t.usuallyAfter}
        <p />
        {t.current} <br />
        <code>API_ENDPOINT={getApiEndpoint()}</code>
      </Text>
    </div>
  );
}
