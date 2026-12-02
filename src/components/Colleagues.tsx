import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAppSelector, useCanWrite, useColleaguesSorted, useWrite } from "../state/hooks";
import { selectEmailDomain } from "../state/selectors";
import type { Colleague } from "../types";
import { emailError, normalizeDomain, normalizePayUrl, personKey } from "../utils";
import { ConfirmButton } from "./ConfirmButton";
import { between, btn, btnGhost, btnPrimary, cx, empty, emptyTitle, err, fieldLabel, grid2, listRow, method, mono, muted, panel, panelFlush, row, small, stack } from "../cls";

export default function Colleagues() {
  const { t } = useTranslation();
  const list = useColleaguesSorted();
  const emailDomain = useAppSelector(selectEmailDomain);
  const canWrite = useCanWrite();
  const write = useWrite();
  const [editing, setEditing] = useState<string | null>(null); // null | "new" | id
  const [domainDraft, setDomainDraft] = useState<string | null>(null);

  const saveDomain = async (e: FormEvent) => {
    e.preventDefault();
    const d = normalizeDomain(domainDraft ?? "");
    const ok = await write((s) => s.set("settings", "general", { emailDomain: d }), d ? t("colleagues.domainSet", { domain: d }) : t("colleagues.domainRemoved"));
    if (ok) setDomainDraft(null);
  };

  return (
    <>
      <div className={cx(row, between)}>
        <h1>{t("colleagues.title")}</h1>
        {canWrite && !editing && <button className={btnPrimary} onClick={() => setEditing("new")}>{t("colleagues.add")}</button>}
      </div>

      <form className={panel} onSubmit={saveDomain}>
        <div className={cx(row, between)}>
          <div className="grid gap-0.5">
            <h3>{t("colleagues.domainTitle")}</h3>
            <span className={cx(muted, small)}>
              {emailDomain ? t("colleagues.domainOnly", { domain: emailDomain }) : t("colleagues.noDomain")}
            </span>
          </div>
          {canWrite && domainDraft == null && <button type="button" className={btn} onClick={() => setDomainDraft(emailDomain)}>{emailDomain ? t("colleagues.change") : t("colleagues.setDomain")}</button>}
        </div>
        {domainDraft != null && (
          <div className={row}>
            <span className={mono}>@</span>
            <input autoFocus className={cx(mono, "min-w-40 flex-1")} value={domainDraft} placeholder={t("colleagues.domainPlaceholder")} onChange={(e) => setDomainDraft(e.target.value)} />
            <button className={btnPrimary} type="submit">{t("common.save")}</button>
            <button className={btnGhost} type="button" onClick={() => setDomainDraft(null)}>{t("common.cancel")}</button>
          </div>
        )}
      </form>

      {editing === "new" && <ColleagueEditor onClose={() => setEditing(null)} />}

      {!list.length && editing !== "new" ? (
        <div className={empty}>
          <b className={emptyTitle}>{t("colleagues.emptyTitle")}</b>
          <p>{t("colleagues.emptyText")}</p>
          {canWrite && <button className={btnPrimary} onClick={() => setEditing("new")}>{t("colleagues.add")}</button>}
        </div>
      ) : list.length > 0 && (
        <div className={panelFlush}>
          {list.map((c) => editing === c.id ? (
            <div key={c.id} className="py-3"><ColleagueEditor colleague={c} onClose={() => setEditing(null)} /></div>
          ) : (
            <div key={c.id} className={listRow}>
              <div className="grid min-w-0 gap-0.5">
                <b>{c.nickname ? <>{c.nickname} <span className={cx(muted, "font-normal")}>· {c.name}</span></> : c.name}</b>
                <span className={cx(muted, small, mono)}>{c.email}</span>
                {(c.satispayUrl || c.paypalUrl) && (
                  <span className={cx(row, "gap-1.5")}>
                    {c.satispayUrl && <a className={method} href={c.satispayUrl} target="_blank" rel="noopener noreferrer">Satispay</a>}
                    {c.paypalUrl && <a className={method} href={c.paypalUrl} target="_blank" rel="noopener noreferrer">PayPal</a>}
                  </span>
                )}
              </div>
              {canWrite && (
                <div className={cx(row, "gap-1")}>
                  <button className={btn} onClick={() => setEditing(c.id)}>{t("common.edit")}</button>
                  <ConfirmButton label={t("common.delete")} armedLabel={t("common.confirm")} onConfirm={() => write((s) => s.del("colleagues", c.id), t("colleagues.deleted"))} />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function ColleagueEditor({ colleague: c, onClose }: { colleague?: Colleague; onClose: () => void }) {
  const { t } = useTranslation();
  const colleaguesSorted = useColleaguesSorted();
  const emailDomain = useAppSelector(selectEmailDomain);
  const write = useWrite();
  const [name, setName] = useState(c?.name || "");
  const [nickname, setNickname] = useState(c?.nickname || "");
  const [email, setEmail] = useState(c?.email || "");
  const [satispay, setSatispay] = useState(c?.satispayUrl || "");
  const [paypal, setPaypal] = useState(c?.paypalUrl || "");
  const [error, setError] = useState("");

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, " ");
    const m = email.trim().toLowerCase();
    const nick = nickname.trim().replace(/\s+/g, " ");
    const taken = (x: { name: string; nickname?: string }) => [x.name, x.nickname].some((v) => v && personKey(v) === personKey(nick));
    const others = colleaguesSorted.filter((x) => x.id !== c?.id);
    const err = !n ? t("colleagues.errNoName")
      : emailError(m, emailDomain)
      || (others.some((x) => x.email.toLowerCase() === m) ? t("colleagues.errEmailTaken") : "")
      || (others.some((x) => personKey(x.name) === personKey(n)) ? t("colleagues.errNameTaken") : "")
      || (nick && others.some(taken) ? t("colleagues.errNicknameTaken", { nickname: nick }) : "");
    const sUrl = normalizePayUrl(satispay), pUrl = normalizePayUrl(paypal);
    const linkErr = err ? "" : sUrl == null ? t("colleagues.errSatispay")
      : pUrl == null ? t("colleagues.errPaypal") : "";
    setError(err || linkErr);
    if (err || linkErr) return;
    const ok = await write((s) => s.set("colleagues", c?.id || s.newId("colleagues"), { name: n, nickname: nick, email: m, satispayUrl: sUrl || "", paypalUrl: pUrl || "" }), c ? t("colleagues.updated") : t("colleagues.registered"));
    if (ok) onClose();
  };

  return (
    <form className={c ? stack : panel} onSubmit={save} autoComplete="off">
      <h2>{c ? t("colleagues.editTitle") : t("colleagues.newTitle")}</h2>
      <div className={grid2}>
        <label className={fieldLabel}>{t("colleagues.fullName")}<input autoFocus value={name} placeholder={t("colleagues.fullNamePlaceholder")} onChange={(e) => setName(e.target.value)} /></label>
        <label className={fieldLabel}>{t("colleagues.nickname")}<input value={nickname} placeholder={t("colleagues.nicknamePlaceholder")} onChange={(e) => setNickname(e.target.value)} /></label>
        <label className={fieldLabel}>{t("colleagues.email")}
          <input type="email" className={mono} value={email} placeholder={t("colleagues.emailPlaceholder", { domain: emailDomain || t("colleagues.domainPlaceholder") })} onChange={(e) => setEmail(e.target.value)} />
        </label>
      </div>
      <div className={grid2}>
        <label className={fieldLabel}>{t("colleagues.satispay")}
          <input inputMode="url" className={mono} value={satispay} placeholder={t("colleagues.satispayPlaceholder")} onChange={(e) => setSatispay(e.target.value)} />
        </label>
        <label className={fieldLabel}>{t("colleagues.paypal")}
          <input inputMode="url" className={mono} value={paypal} placeholder={t("colleagues.paypalPlaceholder")} onChange={(e) => setPaypal(e.target.value)} />
        </label>
      </div>
      <p className={cx(muted, small, "m-0")}>{t("colleagues.linksHint")}</p>
      {error && <p className={err}>{error}</p>}
      <div className={row}>
        <button className={btnPrimary} type="submit">{c ? t("common.save") : t("colleagues.register")}</button>
        <button className={btnGhost} type="button" onClick={onClose}>{t("common.cancel")}</button>
      </div>
    </form>
  );
}
