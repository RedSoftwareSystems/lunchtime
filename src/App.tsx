import { useTranslation } from "react-i18next";
import { useAppSelector } from "./state/hooks";
import { selectLunches, selectLunchView, selectReady, selectTab } from "./state/selectors";
import Layout from "./components/Layout";
import LunchList from "./components/LunchList";
import LunchDetail from "./components/LunchDetail";
import Restaurants from "./components/Restaurants";
import History from "./components/History";
import Colleagues from "./components/Colleagues";
import { empty, emptyTitle } from "./cls";

// Sceglie la vista da mostrare nel Layout. I componenti leggono i dati da Redux (src/state/hooks.ts).
export default function App() {
  return (
    <Layout>
      <CurrentView />
    </Layout>
  );
}

function CurrentView() {
  const { t } = useTranslation();
  const ready = useAppSelector(selectReady);
  const tab = useAppSelector(selectTab);
  const lunchView = useAppSelector(selectLunchView);
  const lunches = useAppSelector(selectLunches);
  const lunch = lunchView && lunches[lunchView.id];

  if (!ready) return <div className={empty}><b className={emptyTitle}>{t("app.loadingTitle")}</b><p>{t("app.loadingText")}</p></div>;
  if (tab === "ristoranti") return <Restaurants />;
  if (tab === "colleghi") return <Colleagues />;
  if (tab === "storico") return <History />;
  return lunch ? <LunchDetail key={lunch.id} lunch={lunch} initialSub={lunchView.sub} initialRid={lunchView.rid} /> : <LunchList />;
}
