type LoaderOptions = {
  apiKey: string;
  nonce: string;
  language: string;
};

type MapsNamespace = typeof google.maps;

const callbackName = "__baltcareGoogleMapsReady";

let pending: Promise<MapsNamespace> | null = null;

export function loadGoogleMaps(options: LoaderOptions): Promise<MapsNamespace> {
  if (typeof window !== "undefined" && window.google?.maps?.Map) {
    return Promise.resolve(window.google.maps);
  }
  if (pending) {
    return pending;
  }

  const created = new Promise<MapsNamespace>((resolve, reject) => {
    const host = window as unknown as Record<string, unknown>;
    host[callbackName] = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Maps did not initialise"));
      }
    };
    host["gm_authFailure"] = () => reject(new Error("Google Maps authentication failed"));

    const script = document.createElement("script");
    const parameters = new URLSearchParams({
      key: options.apiKey,
      callback: callbackName,
      loading: "async",
      v: "weekly",
      language: options.language,
    });
    script.src = `https://maps.googleapis.com/maps/api/js?${parameters.toString()}`;
    script.async = true;
    script.nonce = options.nonce;
    script.onerror = () => reject(new Error("Google Maps script failed to load"));
    document.head.appendChild(script);
  });

  pending = created;
  created.catch(() => {
    pending = null;
  });
  return created;
}
