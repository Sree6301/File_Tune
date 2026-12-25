"use client";

type TokenReply = { access_token?: string };
type TokenClient = { requestAccessToken: (options: { prompt: string }) => void };
declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (options: {
            client_id: string;
            scope: string;
            callback: (reply: TokenReply) => void;
            error_callback: () => void;
          }) => TokenClient;
        };
      };
    };
  }
}

const SCRIPT = "https://accounts.google.com/gsi/client";

/** Loaded ahead of the click, because browsers block a pop-up that opens after a delay. */
export function loadGoogle(): void {
  if (document.querySelector(`script[src="${SCRIPT}"]`)) return;
  const script = document.createElement("script");
  script.src = SCRIPT;
  script.async = true;
  document.head.append(script);
}

export function askGoogle(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!window.google) return reject(new Error("Google sign-in did not load. Use your email instead."));
    const unfinished = () => reject(new Error("Google sign-in was not finished."));
    window.google.accounts.oauth2
      .initTokenClient({
        client_id: clientId,
        scope: "openid email profile",
        callback: (reply) => (reply.access_token ? resolve(reply.access_token) : unfinished()),
        error_callback: unfinished,
      })
      .requestAccessToken({ prompt: "select_account" });
  });
}
