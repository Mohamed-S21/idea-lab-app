// Loads data from the API when a page opens.
//   const { data, error, loading, reload } = useApi("/events");
// "reload" fetches again (for example after a registration).
import { useCallback, useEffect, useState } from "react";
import { api } from "../api/client.js";

export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    setLoading(true);
    return api(path)
      .then((result) => {
        setData(result);
        setError(null);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}
