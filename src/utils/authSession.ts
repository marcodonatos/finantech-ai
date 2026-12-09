const TOKEN_KEY = "finantech-auth-token";

const SESSION_EXPIRED_EVENT =
  "finantech:session-expired";

// ==========================================
// 1. CONTROLE DA SESSÃO
// ==========================================

let sessionGeneration = 0;

let sessionController = new AbortController();

// Impedir reutilização de um token antigo
// caso ocorra falha durante o logout.

let sessionInvalidated = false;

export interface SessionSnapshot {
  readonly token: string;
  readonly generation: number;
  readonly signal: AbortSignal;
}

// ==========================================
// 2. RENOVAR CICLO DE VIDA DA SESSÃO
// ==========================================

function rotateSession(): void {
  const previousController =
    sessionController;

  // Criar uma geração independente antes
  // de cancelar as requisições anteriores.

  sessionGeneration += 1;

  sessionController =
    new AbortController();

  previousController.abort();
}

// ==========================================
// 3. CONSULTAR TOKEN ATUAL
// ==========================================

export function getSessionToken(): string | null {
  if (sessionInvalidated) {
    return null;
  }

  try {
    const token = sessionStorage.getItem(
      TOKEN_KEY
    );

    if (!token?.trim()) {
      return null;
    }

    return token;
  } catch {
    return null;
  }
}

// ==========================================
// 4. CONSULTAR GERAÇÃO DA SESSÃO
// ==========================================

export function getSessionGeneration(): number {
  return sessionGeneration;
}

// ==========================================
// 5. ARMAZENAR TOKEN DA SESSÃO
// ==========================================

export function setSessionToken(
  token: string
): void {
  if (
    typeof token !== "string" ||
    !token.trim() ||
    /\s/.test(token) ||
    token.length > 4096
  ) {
    throw new Error(
      "O servidor retornou um token inválido."
    );
  }

  try {
    sessionStorage.setItem(
      TOKEN_KEY,
      token
    );
  } catch {
    throw new Error(
      "Não foi possível armazenar a sessão no navegador."
    );
  }

  sessionInvalidated = false;

  // Invalidar requisições pertencentes
  // à sessão anterior.

  rotateSession();
}

// ==========================================
// 6. ENCERRAR SESSÃO
// ==========================================

export function clearSessionToken(): void {
  // Bloquear imediatamente o uso
  // da credencial anterior.

  sessionInvalidated = true;

  try {
    sessionStorage.removeItem(
      TOKEN_KEY
    );
  } catch {
    throw new Error(
      "Não foi possível remover a sessão do navegador."
    );
  } finally {
    // Cancelar requisições mesmo quando
    // a remoção do token falhar.

    rotateSession();
  }
}

// ==========================================
// 7. CAPTURAR SESSÃO ATUAL
// ==========================================

export function getSessionSnapshot():
  SessionSnapshot | null {
  const token = getSessionToken();

  if (
    !token ||
    sessionController.signal.aborted
  ) {
    return null;
  }

  return Object.freeze({
    token,
    generation: sessionGeneration,
    signal: sessionController.signal,
  });
}

// ==========================================
// 8. VERIFICAR SESSÃO ATUAL
// ==========================================

export function isCurrentSession(
  snapshot: SessionSnapshot
): boolean {
  return (
    !sessionInvalidated &&

    !snapshot.signal.aborted &&

    snapshot.signal ===
      sessionController.signal &&

    snapshot.generation ===
      sessionGeneration &&

    snapshot.token === getSessionToken()
  );
}

// ==========================================
// 9. COMUNICAR EXPIRAÇÃO DA SESSÃO
// ==========================================

export function notifySessionExpired(
  requestToken: string | null,
  requestGeneration: number
): void {
  if (
    !requestToken ||
    sessionInvalidated
  ) {
    return;
  }

  // A geração deve corresponder
  // obrigatoriamente à sessão atual.

  if (requestGeneration !== sessionGeneration) {
    return;
  }

  const currentToken = getSessionToken();

  // Impedir que uma resposta antiga
  // encerre outra sessão.

  if (currentToken !== requestToken) {
    return;
  }

  window.dispatchEvent(
    new Event(SESSION_EXPIRED_EVENT)
  );
}

// ==========================================
// 10. ESCUTAR EXPIRAÇÃO DA SESSÃO
// ==========================================

export function subscribeToSessionExpired(
  listener: () => void
): () => void {
  window.addEventListener(
    SESSION_EXPIRED_EVENT,
    listener
  );

  return () => {
    window.removeEventListener(
      SESSION_EXPIRED_EVENT,
      listener
    );
  };
}