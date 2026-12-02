import type { RefObject } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "../state/hooks";
import { btn } from "../cls";

export function CopyButton({ text, label, preRef }: { text: string; label?: string; preRef?: RefObject<HTMLPreElement> }) {
  const { t } = useTranslation();
  const toast = useToast();
  const fallback = () => {
    const pre = preRef?.current;
    if (pre) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r); }
    toast(t("ui.copyFallback"));
  };
  return (
    <button type="button" className={btn} onClick={() => {
      try { navigator.clipboard.writeText(text).then(() => toast(t("ui.copied")), fallback); } catch { fallback(); }
    }}>{label ?? t("ui.copyText")}</button>
  );
}
