import { useState } from "react";

import { submitFeedback } from "@/services/feedbackApi";
import { useAuthStore } from "@/store/authStore";

type Props = {
  messageId: string;
};

export function FeedbackButtons({ messageId }: Props) {
  const token = useAuthStore((s) => s.accessToken);
  const [rating, setRating] = useState<1 | -1 | null>(null);
  const [saving, setSaving] = useState(false);

  if (messageId.includes("_tmp_")) return null;

  const send = async (value: 1 | -1) => {
    if (!token || saving) return;
    setSaving(true);
    try {
      await submitFeedback(token, { message_id: messageId, rating: value });
      setRating(value);
    } catch {
      /* ignore */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-2 flex items-center gap-2">
      <span className="text-[11px] text-slate-500">Helpful?</span>
      <button
        type="button"
        disabled={saving}
        onClick={() => void send(1)}
        className={`rounded px-2 py-0.5 text-xs ${rating === 1 ? "bg-green-200 font-semibold" : "hover:bg-slate-200"}`}
        title="Thumbs up"
      >
        👍
      </button>
      <button
        type="button"
        disabled={saving}
        onClick={() => void send(-1)}
        className={`rounded px-2 py-0.5 text-xs ${rating === -1 ? "bg-red-200 font-semibold" : "hover:bg-slate-200"}`}
        title="Thumbs down"
      >
        👎
      </button>
    </div>
  );
}
