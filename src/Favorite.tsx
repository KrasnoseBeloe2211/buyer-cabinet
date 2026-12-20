import { createContext, useContext } from "react";
import { Heart } from "lucide-react";
export const Saved = createContext<{
  ids: number[];
  toggle: (id: number) => void;
}>({
  ids: [],
  toggle: () => {},
});
export function Favorite({ id }: { id: number }) {
  const { ids, toggle } = useContext(Saved);
  const saved = ids.includes(id);
  return (
    <button
      className="fav"
      aria-label={saved ? "Убрать из избранного" : "Добавить в избранное"}
      aria-pressed={saved}
      onClick={() => toggle(id)}
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
