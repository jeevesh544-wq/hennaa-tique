"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { api } from "@/lib/api-client";
import { useSession } from "@/store/session";

export function ReviewForm({ productId, slug }: { productId: string; slug: string }) {
  const user = useSession((s) => s.user);
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [state, setState] = useState<{ busy?: boolean; msg?: string; ok?: boolean }>({});
  const router = useRouter();

  if (!user) {
    return (
      <div className="card p-6 text-center text-sm">
        <Link href={`/login?next=/product/${slug}`} className="font-medium text-brown underline decoration-gold underline-offset-4">
          Sign in
        </Link>{" "}
        to write a review.
      </div>
    );
  }

  return (
    <form
      className="card space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setState({ busy: true });
        try {
          const r = await api<{ message: string }>("/api/reviews", { body: { productId, rating, title, comment } });
          setState({ ok: true, msg: r.message });
          setTitle("");
          setComment("");
          router.refresh();
        } catch (err) {
          setState({ ok: false, msg: (err as Error).message });
        }
      }}
    >
      <h3 className="text-xl">Write a review</h3>
      <div className="flex gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            type="button"
            key={i}
            role="radio"
            aria-checked={rating === i}
            aria-label={`${i} star${i > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(0)}
            onClick={() => setRating(i)}
          >
            <Star size={26} className={(hover || rating) >= i ? "fill-gold text-gold" : "text-gold/30"} />
          </button>
        ))}
      </div>
      <input className="input" placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      <textarea className="input min-h-28" placeholder="How was the stain, fit or finish?" value={comment} onChange={(e) => setComment(e.target.value)} required minLength={10} maxLength={2000} />
      <button className="btn-primary" disabled={state.busy}>
        {state.busy ? "Submitting…" : "Submit review"}
      </button>
      {state.msg && <p className={`text-sm ${state.ok ? "text-forest" : "text-red-600"}`}>{state.msg}</p>}
    </form>
  );
}
