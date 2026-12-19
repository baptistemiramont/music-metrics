import { useState } from "react";
import { useSelector } from "react-redux";
import { api } from "../../services/apis/api";
import Header from "../../components/Header";
import TitleCard from "../../components/TitleCard";
import {
  selectRawAllInterval,
  selectRawIntervalDetail,
} from "../../services/redux/modules/user/selector";
import { useInfiniteScroll } from "../../services/hooks/scrolling";
import { useListOrder } from "../../services/hooks/useListOrder";
import { historyColumns } from "../../services/listOrder";
import ListFilters, { NoMatch } from "../../components/ListFilters";
import CheckboxWithText from "../../components/CheckboxWithText";
import { SELECTION_HELP } from "../../components/Selectable/Selectable.context";
import { sharedTexts } from "../../services/sharedTexts";
import Listens from "./Listens";
import { texts } from "./texts";
import s from "./index.module.css";

export default function History() {
  const { interval } = useSelector(selectRawIntervalDetail);
  const { interval: allInterval } = useSelector(selectRawAllInterval);
  const [followInterval, setFollowInterval] = useState(true);
  const listOrder = useListOrder(historyColumns);
  const list = useInfiniteScroll(
    followInterval ? interval : allInterval,
    api.getTracks,
    listOrder.request,
  );
  const t = texts().history;

  return (
    <div>
      <Header title={sharedTexts().pages.history} subtitle={t.subtitle} />
      <div className={s.content}>
        <TitleCard
          title={t.title}
          info={SELECTION_HELP}
          wrapRight
          right={
            <ListFilters
              listOrder={listOrder}
              label={t.search}
              interval={followInterval ? interval : allInterval}>
              <CheckboxWithText
                checked={followInterval}
                onChecked={setFollowInterval}
                text={t.followInterval}
              />
            </ListFilters>
          }>
          <Listens
            list={list}
            sorting={listOrder}
            onSort={listOrder.onSort}
            empty={<NoMatch listOrder={listOrder} />}
          />
        </TitleCard>
      </div>
    </div>
  );
}
