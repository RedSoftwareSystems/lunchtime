import { useTranslation } from "react-i18next";
import { pillOpen, pillSent } from "../cls";

export function StatusPill({ sent }: { sent: boolean }) {
  const { t } = useTranslation();
  return <span className={sent ? pillSent : pillOpen}>{sent ? t("ui.sent") : t("ui.open")}</span>;
}
