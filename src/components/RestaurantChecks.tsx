import { useTranslation } from "react-i18next";
import { useRestaurantsSorted } from "../state/hooks";
import { check, checkbox, cx, muted, small } from "../cls";

export function RestaurantChecks({ selected, onToggle, locked = [] }: { selected: string[]; onToggle: (id: string) => void; locked?: string[] }) {
  const { t } = useTranslation();
  const restaurantsSorted = useRestaurantsSorted();
  if (!restaurantsSorted.length) return <p className={cx(muted, small)}>{t("ui.noRestaurants")}</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {restaurantsSorted.map((r) => {
        const on = selected.includes(r.id), isLocked = locked.includes(r.id);
        return (
          <label key={r.id} className={check(on, { locked: isLocked })} title={isLocked ? t("ui.hasOrders") : undefined}>
            <input type="checkbox" className={checkbox} checked={on} disabled={isLocked} onChange={() => onToggle(r.id)} />
            {r.name}
            {!(r.menu || []).length && <span className={cx(muted, small)}>{t("ui.noMenu")}</span>}
          </label>
        );
      })}
    </div>
  );
}
