import { useTranslation } from "react-i18next";
import { useToast } from "../state/hooks";
import { btnSmall, cx, mono } from "../cls";

/** Numero da chiamare: link per telefonare (da telefono) + copia; il numero resta selezionabile. */
export function PhoneLink({ phone }: { phone: string }) {
  const { t } = useTranslation();
  const toast = useToast();
  const tel = phone.replace(/[^\d+]/g, "");
  return (
    <span className="inline-flex items-center gap-0.5">
      <a className={cx(mono, "text-[0.95rem] font-medium text-accent no-underline hover:underline")} href={`tel:${tel}`}>{phone}</a>
      <button type="button" className={btnSmall} onClick={() => {
        try { navigator.clipboard.writeText(phone).then(() => toast(t("ui.phoneCopied")), () => toast(t("ui.phoneCopyUnavailable"))); }
        catch { toast(t("ui.phoneCopyUnavailable")); }
      }}>{t("common.copy")}</button>
    </span>
  );
}
