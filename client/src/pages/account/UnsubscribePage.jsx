// The page opened from the link at the bottom of a group email: /unsubscribe?u=12&s=...
// The member clicks a button to confirm. (Mail apps sometimes open links by
// themselves, so opening the page alone changes nothing.)
import { useState } from "react";
import { useSearchParams } from "react-router";
import { api } from "../../api/client.js";
import { useLanguage } from "../../i18n/LanguageContext.jsx";
import { ErrorMessage } from "../../components/ErrorMessage.jsx";

export function UnsubscribePage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  async function confirm() {
    setError(null);
    try {
      await api("/auth/unsubscribe", {
        method: "POST",
        body: { userId: Number(searchParams.get("u")), signature: searchParams.get("s") ?? "" },
      });
      setDone(true);
    } catch (apiError) {
      setError(apiError);
    }
  }

  return (
    <div className="container page narrow">
      <h1>{t("unsubscribe.title")}</h1>
      {done ? (
        <p className="alert alert-success" role="status">
          {t("unsubscribe.done")}
        </p>
      ) : (
        <div className="card stack">
          <p>{t("unsubscribe.text")}</p>
          <ErrorMessage error={error} />
          <div>
            <button type="button" className="button" onClick={confirm}>
              {t("unsubscribe.button")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
