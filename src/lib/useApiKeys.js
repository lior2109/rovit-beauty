import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";

let _cache = null;
let _promise = null;

/**
 * Returns a boolean map of which API keys are configured on the server.
 * { krea: true, ideogram: true, runway: false, ... }
 * Fetches once per page load (cached).
 */
export function useApiKeys() {
  const [apiKeys, setApiKeys] = useState(_cache || {});
  useEffect(() => {
    if (_cache) { setApiKeys(_cache); return; }
    if (!_promise) {
      _promise = base44.functions.invoke("checkApiKeysStatus", {})
        .then(res => { _cache = res.data || {}; return _cache; })
        .catch(() => { _cache = {}; return {}; });
    }
    _promise.then(keys => setApiKeys(keys));
  }, []);
  return apiKeys;
}
