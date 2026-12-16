declare global {
  interface Window {
    retryChunk: typeof retryChunk;
  }
}

async function unregisterWorker() {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    await registration?.unregister();
  } catch {
    // Browsers can block access to service workers in private mode.
  }
}

export async function retryChunk(url: URL, error: unknown) {
  // Don't re-run modules that threw while evaluating their own code.
  if (!(error instanceof TypeError) || !/import|module|fetch|load/i.test(error.message)) {
    throw error;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    void unregisterWorker();
    await new Promise((resolve) => setTimeout(resolve, 100));
    url.searchParams.set("t", String(Date.now()));
    try {
      return await import(/* @vite-ignore */ url.href);
    } catch (cause) {
      error = cause;
    }
  }
  await unregisterWorker();
  const page = new URL(location.href);
  if (!page.searchParams.has("t")) {
    page.searchParams.set("t", String(Date.now()));
    location.replace(page);
  }
  throw new Error(`Loading chunk ${url.pathname} failed after 5 retries`, { cause: error });
}
