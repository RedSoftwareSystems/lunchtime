// Tipi minimi del runtime artifact claude.ai (window.claude.use), solo per ciò che l'app usa.

interface ClaudeDocSnapshot {
  id: string;
  data(): Record<string, unknown> | undefined;
}
interface ClaudeQuerySnapshot {
  docs: ClaudeDocSnapshot[];
  metadata: { fromCache: boolean; hasPendingWrites: boolean };
}
interface ClaudeDocRef {
  id: string;
  set(data: Record<string, unknown>): Promise<void>;
  update(data: Record<string, unknown>): Promise<void>;
  delete(): Promise<void>;
}
interface ClaudeCollectionRef {
  doc(id?: string): ClaudeDocRef;
  onSnapshot(next: (s: ClaudeQuerySnapshot) => void, error?: (e: { code: string; message: string }) => void): () => void;
}
interface ClaudeDB {
  doc(path: string): ClaudeDocRef;
  collection(path: string): ClaudeCollectionRef;
}
interface ClaudeUser {
  can(name: string): Promise<boolean | null>;
}
interface ClaudeRuntime {
  use(name: "db"): Promise<ClaudeDB | null>;
  use(name: "user"): Promise<ClaudeUser | null>;
}
interface Window {
  claude?: ClaudeRuntime;
}
