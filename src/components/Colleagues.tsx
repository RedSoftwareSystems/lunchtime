import { useState, type FormEvent } from "react";
import { useApp } from "../App";
import type { Colleague } from "../types";
import { emailError, normalizeDomain, personKey } from "../utils";
import { ConfirmButton } from "./ui";
import { between, btn, btnGhost, btnPrimary, cx, empty, emptyTitle, err, fieldLabel, grid2, listRow, mono, muted, panel, panelFlush, row, small, stack } from "../cls";

export default function Colleagues() {
  const { colleaguesSorted: list, emailDomain, canWrite, write } = useApp();
  const [editing, setEditing] = useState<string | null>(null); // null | "new" | id
  const [domainDraft, setDomainDraft] = useState<string | null>(null);

  const saveDomain = async (e: FormEvent) => {
    e.preventDefault();
    const d = normalizeDomain(domainDraft ?? "");
    const ok = await write((s) => s.set("settings", "general", { emailDomain: d }), d ? `Dominio impostato: @${d}` : "Dominio rimosso");
    if (ok) setDomainDraft(null);
  };

  return (
    <>
      <div className={cx(row, between)}>
        <h1>Colleghi</h1>
        {canWrite && !editing && <button className={btnPrimary} onClick={() => setEditing("new")}>Aggiungi collega</button>}
      </div>

      <form className={panel} onSubmit={saveDomain}>
        <div className={cx(row, between)}>
          <div className="grid gap-0.5">
            <h3>Dominio aziendale</h3>
            <span className={cx(muted, small)}>
              {emailDomain ? `Si possono registrare solo mail che finiscono con @${emailDomain}.` : "Nessun dominio impostato: qualsiasi mail è accettata."}
            </span>
          </div>
          {canWrite && domainDraft == null && <button type="button" className={btn} onClick={() => setDomainDraft(emailDomain)}>{emailDomain ? "Cambia" : "Imposta dominio"}</button>}
        </div>
        {domainDraft != null && (
          <div className={row}>
            <span className={mono}>@</span>
            <input autoFocus className={cx(mono, "min-w-40 flex-1")} value={domainDraft} placeholder="azienda.it" onChange={(e) => setDomainDraft(e.target.value)} />
            <button className={btnPrimary} type="submit">Salva</button>
            <button className={btnGhost} type="button" onClick={() => setDomainDraft(null)}>Annulla</button>
          </div>
        )}
      </form>

      {editing === "new" && <ColleagueEditor onClose={() => setEditing(null)} />}

      {!list.length && editing !== "new" ? (
        <div className={empty}>
          <b className={emptyTitle}>Nessun collega registrato</b>
          <p>Registra nome e mail aziendale dei colleghi: compariranno nella tendina "Collega" quando si aggiunge un piatto. Chi non è in elenco può sempre scrivere il proprio nome.</p>
          {canWrite && <button className={btnPrimary} onClick={() => setEditing("new")}>Aggiungi collega</button>}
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
              </div>
              {canWrite && (
                <div className={cx(row, "gap-1")}>
                  <button className={btn} onClick={() => setEditing(c.id)}>Modifica</button>
                  <ConfirmButton label="Elimina" armedLabel="Conferma" onConfirm={() => write((s) => s.del("colleagues", c.id), "Collega eliminato")} />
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
  const { colleaguesSorted, emailDomain, write } = useApp();
  const [name, setName] = useState(c?.name || "");
  const [nickname, setNickname] = useState(c?.nickname || "");
  const [email, setEmail] = useState(c?.email || "");
  const [error, setError] = useState("");

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, " ");
    const m = email.trim().toLowerCase();
    const nick = nickname.trim().replace(/\s+/g, " ");
    const taken = (x: { name: string; nickname?: string }) => [x.name, x.nickname].some((v) => v && personKey(v) === personKey(nick));
    const others = colleaguesSorted.filter((x) => x.id !== c?.id);
    const err = !n ? "Scrivi nome e cognome."
      : emailError(m, emailDomain)
      || (others.some((x) => x.email.toLowerCase() === m) ? "Questa mail è già registrata." : "")
      || (others.some((x) => personKey(x.name) === personKey(n)) ? "C'è già un collega con questo nome: aggiungi l'iniziale del cognome per distinguerli." : "")
      || (nick && others.some(taken) ? `Il soprannome “${nick}” è già usato da un altro collega.` : "");
    setError(err);
    if (err) return;
    const ok = await write((s) => s.set("colleagues", c?.id || s.newId("colleagues"), { name: n, nickname: nick, email: m }), c ? "Collega aggiornato" : "Collega registrato");
    if (ok) onClose();
  };

  return (
    <form className={c ? stack : panel} onSubmit={save} autoComplete="off">
      <h2>{c ? "Modifica collega" : "Nuovo collega"}</h2>
      <div className={grid2}>
        <label className={fieldLabel}>Nome e cognome<input autoFocus value={name} placeholder="es. Maria Rossi" onChange={(e) => setName(e.target.value)} /></label>
        <label className={fieldLabel}>Soprannome (facoltativo)<input value={nickname} placeholder="es. Mari" onChange={(e) => setNickname(e.target.value)} /></label>
        <label className={fieldLabel}>Mail aziendale
          <input type="email" className={mono} value={email} placeholder={emailDomain ? `nome.cognome@${emailDomain}` : "nome.cognome@azienda.it"} onChange={(e) => setEmail(e.target.value)} />
        </label>
      </div>
      {error && <p className={err}>{error}</p>}
      <div className={row}>
        <button className={btnPrimary} type="submit">{c ? "Salva" : "Registra collega"}</button>
        <button className={btnGhost} type="button" onClick={onClose}>Annulla</button>
      </div>
    </form>
  );
}
