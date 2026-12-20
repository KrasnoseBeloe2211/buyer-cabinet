import { Favorite } from "./Favorite";
import { usePriceMotion } from "./motion";
import { createContext, useContext, useState } from "react";
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  Search,
  Package,
  Check,
} from "lucide-react";
import type { Order } from "../contract";
import "./cart.css";

type Item = Order["items"][number];
export type Quantities = Record<string, number>;
const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
export const money = (n: number) => format.format(n / 100) + " ₽";
export const CartContext = createContext<{
  qty: Quantities;
  change: (q: Quantities) => void;
}>({ qty: {}, change: () => {} });
function changeCount(qty: Quantities, id: number, count: number) {
  const next = { ...qty };
  if (count <= 0) delete next[id];
  else next[id] = Math.min(9999, count);
  return next;
}
export function AddItem({
  id,
  compact = false,
}: {
  id: number;
  compact?: boolean;
}) {
  const { qty, change } = useContext(CartContext);
  return qty[id] ? (
    <a href="#cart" className="added" aria-label="Перейти в корзину">
      <Check size={17} />
      {!compact && "В корзине · "}
      {qty[id]}
    </a>
  ) : (
    <button
      className={compact ? "buyIcon" : "action buy"}
      aria-label="Добавить в корзину"
      onClick={() => change(changeCount(qty, id, 1))}
    >
      <ShoppingCart size={17} />
      {!compact && "В корзину"}
    </button>
  );
}
function Counter({ n, set }: { n: number; set: (n: number) => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  function commit() {
    const number = Number(edit);
    if (edit !== null && Number.isInteger(number) && number > 0) set(number);
    setEdit(null);
  }
  return (
    <div className="counter">
      <button
        aria-label="Уменьшить количество"
        disabled={n === 1}
        onClick={() => set(n - 1)}
      >
        <Minus size={16} />
      </button>
      <input
        aria-label="Количество"
        inputMode="numeric"
        maxLength={4}
        value={edit ?? n}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          if (/^\d*$/.test(e.target.value)) setEdit(e.target.value);
        }}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
      />
      <button
        aria-label="Увеличить количество"
        disabled={n === 9999}
        onClick={() => set(n + 1)}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
export function Catalog({
  items,
  qty,
  change,
  back,
}: {
  items: Item[];
  qty: Quantities;
  change: (v: Quantities) => void;
  back: string;
}) {
  const [query, setQuery] = useState("");
  const rows = items.filter((i) =>
    [i.clientName, i.supplierName, i.supplierSku]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <main className="wrap">
      <div className="heading">
        <h1>Каталог товаров</h1>
        <a className="action" href={back}>
          <ShoppingCart size={17} />
          {back === "#cart" ? "Корзина" : "Черновик"} ·{" "}
          {Object.keys(qty).length}
        </a>
      </div>
      <article className="products">
        <div className="toolbar">
          <h2>Товары из заявок</h2>
          <label className="search">
            <Search size={16} />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Название или артикул"
              aria-label="Поиск по каталогу"
            />
          </label>
        </div>
        {rows.map((i) => (
          <div key={i.id} className="catalogRow">
            <i>
              <Package size={20} />
            </i>
            <div className="catalogName">
              <Favorite id={i.id} />
              <div>
                <b>{i.supplierName ?? i.clientName}</b>
                <small>{i.supplierSku ?? "Нужен подбор"}</small>
              </div>
            </div>
            <strong>
              {i.unitPriceKopecks === null
                ? "Цена по запросу"
                : money(i.unitPriceKopecks) + " / " + i.unit}
            </strong>
            {qty[i.id] ? (
              <Counter
                n={qty[i.id]}
                set={(n) => change(changeCount(qty, i.id, n))}
              />
            ) : (
              <button
                className="action buy"
                onClick={() => change(changeCount(qty, i.id, 1))}
              >
                <Plus size={16} />
                {back === "#cart" ? "В корзину" : "Добавить"}
              </button>
            )}
          </div>
        ))}
        {!rows.length && <p className="empty">Товары не найдены</p>}
      </article>
    </main>
  );
}
type Props = {
  items: Item[];
  qty: Quantities;
  change?: (q: Quantities) => void;
  save?: () => void;
  submit?: () => void;
  remove?: () => void;
  number?: string;
  details?: React.ReactNode;
};
export function Basket({
  items,
  qty,
  change,
  save,
  submit,
  remove,
  number,
  details,
}: Props) {
  const [confirm, setConfirm] = useState(false);
  const rows = items.filter((i) => qty[i.id]);
  const priced = rows.filter((i) => i.unitPriceKopecks !== null);
  const sum = priced.reduce((a, i) => a + qty[i.id] * i.unitPriceKopecks!, 0);
  usePriceMotion(sum);
  const catalog = remove ? "#new/" + number : "#new";
  return (
    <main className="wrap">
      <a className="back" href="#orders">
        ← Все заявки
      </a>
      <div className="heading">
        <h1>
          {remove ? "Черновик" : change ? "Корзина" : "Заявка № " + number}
        </h1>
        {change && rows.length > 0 && (
          <a href={catalog} className="action">
            <Plus size={17} />
            Добавить товары
          </a>
        )}
      </div>
      {!change && (
        <p className="notice" role="status">
          Заявка создана в демо-режиме и сохранена в этом браузере. Поставщику
          она не отправлена.
        </p>
      )}
      {rows.length === 0 ? (
        <article className="panel blank">
          <i>
            <ShoppingCart />
          </i>
          <h2>{remove ? "В черновике нет товаров" : "Корзина пуста"}</h2>
          <p>Выберите товары для новой заявки.</p>
          <a className="action" href={catalog}>
            Открыть каталог <ArrowRight size={17} />
          </a>
        </article>
      ) : (
        <div className="basket">
          <div className="checkout">
            <article className="products">
              {rows.map((i) => (
                <div className="cartRow" key={i.id}>
                  <div>
                    <b>{i.supplierName ?? i.clientName}</b>
                    <small>
                      {i.unitPriceKopecks === null
                        ? "Нужен подбор"
                        : money(i.unitPriceKopecks) + " / " + i.unit}
                    </small>
                  </div>
                  {change ? (
                    <Counter
                      n={qty[i.id]}
                      set={(n) => change(changeCount(qty, i.id, n))}
                    />
                  ) : (
                    <span>
                      {qty[i.id]} {i.unit}
                    </span>
                  )}
                  <strong>
                    {i.unitPriceKopecks === null
                      ? "По запросу"
                      : money(i.unitPriceKopecks * qty[i.id])}
                  </strong>
                  {change && (
                    <button
                      className="trash"
                      aria-label="Удалить товар"
                      onClick={() => change(changeCount(qty, i.id, 0))}
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              ))}
            </article>
            {details}
          </div>
          <article className="panel summaryBox">
            <h2>{change ? "Ваша заявка" : "Состав заявки"}</h2>
            <p>Позиций · {rows.length}</p>
            <p>Количество · {rows.reduce((a, i) => a + qty[i.id], 0)} шт.</p>
            <hr />
            <p>Предварительный итог</p>
            <b aria-live="polite">
              {priced.length ? money(sum) : "Цена по запросу"}
            </b>
            <p>
              {priced.length !== rows.length
                ? "Товары без цены не включены в итог. "
                : ""}
              Цены из прошлых заявок могут измениться.
            </p>
            {submit && (
              <button className="action" onClick={submit}>
                Создать заявку <ArrowRight size={18} />
              </button>
            )}
            {save && (
              <button
                className={submit ? "secondary" : "action"}
                onClick={save}
              >
                {remove ? "Сохранить изменения" : "Сохранить черновик"}
              </button>
            )}
            {change && <small>Демо-режим. Без отправки поставщику.</small>}
          </article>
        </div>
      )}
      {remove && (
        <button
          className="remove"
          onClick={() => (confirm ? remove() : setConfirm(true))}
        >
          {confirm ? "Подтвердить удаление" : "Удалить черновик"}
        </button>
      )}
    </main>
  );
}
