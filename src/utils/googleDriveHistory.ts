import type { ChatMessage } from '../types';

const DRIVE_HISTORY_FILENAME = 'vibey-chat-history.json';
const DRIVE_SCOPE = 'openid email profile https://www.googleapis.com/auth/drive.file';

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleWindow extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (cfg: {
          client_id: string;
          scope: string;
          prompt?: string;
          callback: (resp: GoogleTokenResponse) => void;
          error_callback?: (err: { message?: string; type?: string }) => void;
        }) => {
          requestAccessToken: (opts?: { prompt?: string }) => void;
        };
      };
    };
  };
}

let gsiScriptPromise: Promise<void> | null = null;

function ensureGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser environment.'));
  }
  const gw = window as GoogleWindow;
  if (gw.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (!gsiScriptPromise) {
    gsiScriptPromise = new Promise<void>((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://accounts.google.com/gsi/client"]'
      );
      if (existing) {
        existing.addEventListener('load', () => resolve(), { once: true });
        existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In.')), {
          once: true,
        });
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => {
        gsiScriptPromise = null;
        reject(new Error('Could not load Google Sign-In script.'));
      };
      document.head.appendChild(script);
    });
  }
  return gsiScriptPromise;
}

export async function signInWithGoogleDrive(clientId: string): Promise<{
  accessToken: string;
  name: string;
  email: string;
  picture?: string;
}> {
  if (!clientId.trim()) {
    throw new Error('Google OAuth Client ID is not configured yet.');
  }

  await ensureGoogleIdentityScript();
  const gw = window as GoogleWindow;
  const oauth2 = gw.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error('Google Sign-In could not initialize.');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: DRIVE_SCOPE,
      prompt: 'select_account',
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error_description || resp.error || 'Google sign-in was cancelled.'));
          return;
        }
        resolve(resp.access_token);
      },
      error_callback: (err) => {
        reject(new Error(err.message || err.type || 'Google sign-in failed.'));
      },
    });
    client.requestAccessToken({ prompt: 'select_account' });
  });

  const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!profileRes.ok) {
    throw new Error('Could not fetch Google profile information.');
  }
  const profile = (await profileRes.json()) as {
    name?: string;
    email?: string;
    picture?: string;
  };
  if (!profile.email) {
    throw new Error('Gmail address was not provided by Google.');
  }

  return {
    accessToken,
    name: profile.name || profile.email.split('@')[0],
    email: profile.email,
    picture: profile.picture,
  };
}

export async function loadChatHistoryFromDrive(accessToken: string): Promise<{
  fileId: string | null;
  messages: ChatMessage[];
}> {
  const query = encodeURIComponent(`name='${DRIVE_HISTORY_FILENAME}' and trashed=false`);
  const listRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=1&spaces=drive`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!listRes.ok) {
    throw new Error(`Google Drive read failed (${listRes.status})`);
  }
  const listData = (await listRes.json()) as { files?: Array<{ id?: string }> };
  const fileId = listData.files?.[0]?.id || null;
  if (!fileId) {
    return { fileId: null, messages: [] };
  }

  const fileRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!fileRes.ok) {
    return { fileId, messages: [] };
  }

  const raw = (await fileRes.json().catch(() => null)) as { messages?: unknown[] } | unknown[] | null;
  const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.messages) ? raw.messages : [];
  const validMessages = arr.filter(
    (m): m is ChatMessage =>
      Boolean(m) &&
      typeof m === 'object' &&
      typeof (m as ChatMessage).id === 'string' &&
      ((m as ChatMessage).role === 'user' || (m as ChatMessage).role === 'vibey') &&
      typeof (m as ChatMessage).text === 'string' &&
      ((m as ChatMessage).language === 'en' || (m as ChatMessage).language === 'ml')
  );

  return { fileId, messages: validMessages.slice(-200) };
}

export async function saveChatHistoryToDrive(
  accessToken: string,
  messages: ChatMessage[],
  existingFileId?: string | null
): Promise<string> {
  const payload = JSON.stringify({
    app: 'VIBEY AI — VIBE IN VALUES',
    updatedAt: Date.now(),
    messages: messages.slice(-200),
  });

  if (existingFileId) {
    const patchRes = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=media`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: payload,
      }
    );
    if (patchRes.ok) {
      return existingFileId;
    }
  }

  const boundary = `vibey_drive_${Date.now()}`;
  const metadata = JSON.stringify({
    name: DRIVE_HISTORY_FILENAME,
    mimeType: 'application/json',
  });
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${payload}\r\n` +
    `--${boundary}--`;

  const createRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  if (!createRes.ok) {
    throw new Error(`Google Drive save failed (${createRes.status})`);
  }
  const created = (await createRes.json()) as { id?: string };
  if (!created.id) {
    throw new Error('Google Drive did not return a file ID.');
  }
  return created.id;
}
