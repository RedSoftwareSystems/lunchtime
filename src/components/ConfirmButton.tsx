import { useEffect, useRef, useState } from "react";
import { btnDanger, btnDangerArmed } from "../cls";

/** Pulsante distruttivo a due tocchi (le finestre confirm() non funzionano negli artifact). */
export function ConfirmButton({ label, armedLabel, onConfirm }: { label: string; armedLabel: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" className={armed ? btnDangerArmed : btnDanger} onClick={() => {
      if (armed) { setArmed(false); onConfirm(); return; }
      setArmed(true); clearTimeout(t.current); t.current = setTimeout(() => setArmed(false), 4000);
    }}>{armed ? armedLabel : label}</button>
  );
}
