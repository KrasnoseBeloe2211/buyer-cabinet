import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ComponentType,
} from "react";
import {
  ClipboardList,
  Heart,
  FileText,
  UserRound,
  ArrowRight,
  Plus,
  ChevronRight,
  Building2,
  Package,
  Download,
  Search,
  Check,
} from "lucide-react";
import { z } from "zod";
import type { Account, Order } from "../contract";
import { scenario, type Scene } from "./scenarios";
import "./portal.css";
const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
export const money = (n: number) => format.format(n / 100) + " ₽";
const profileSchema = z.object({
  name: z.string().trim().max(80),
  email: z.email(),
  phone: z.string().max(30),
});
const localSchema = z.object({
  favorites: z.array(z.int()),
  profile: profileSchema,
  drafts: z.array(
    z.object({
      id: z.string(),
      quantities: z.record(z.string(), z.int().min(1).max(9999)),
    }),
  ),
});
type Local = z.infer<typeof localSchema>;
const key = "snab-account-v1";
function load(order: Order): Local {
  try {
    return localSchema.parse(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return {
      favorites: [1, 5, 9],
      profile: { name: "", phone: "", email: order.payer.email },
      drafts: [],
    };
  }
}
const Saved = createContext<{ ids: number[]; toggle: (id: number) => void }>({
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
const nav = [
  ["orders", "Заявки", ClipboardList],
  ["favorites", "Избранное", Heart],
  ["documents", "Документы", FileText],
  ["profile", "Профиль", UserRound],
] as const;
type Props = {
  account: Account;
  Detail: ComponentType<{ order: Order }>;
  Products: ComponentType<{ scene: Scene }>;
};
type Item = Order["items"][number];
const total = (items: Item[]) =>
  items.reduce((s, i) => s + (i.lineTotalKopecks ?? 0), 0);
export function Portal({
  account: { order: o, history },
  Detail,
  Products,
}: Props) {
  const [local, setLocal] = useState(() => load(o));
  const [warning, setWarning] = useState(false);
  const [route, setRoute] = useState(location.hash.slice(1));
  const [filter, setFilter] = useState(0);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const change = () => {
      setRoute(location.hash.slice(1));
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const [page, num] = route.split("/");
  const active = nav.some(([k]) => k === page) ? page : "orders";
  function update(patch: Partial<Local>) {
    const state = { ...local, ...patch };
    setLocal(state);
    try {
      localStorage.setItem(key, JSON.stringify(state));
      setWarning(false);
    } catch {
      setWarning(true);
    }
  }
  const { favorites, drafts, profile } = local;
  const saved = {
    ids: favorites,
    toggle: (id: number) =>
      update({
        favorites: favorites.includes(id)
          ? favorites.filter((n) => n !== id)
          : [...favorites, id],
      }),
  };
  const orders = history.map((h) => ({
    ...h,
    items: o.items.filter((i) => h.ids.includes(i.id)),
  }));
  const current = orders.find((h) => h.number === num);
  const draft = drafts.find((d) => d.id === num);
  const primary = "#order/" + o.number;
  const main = (
    <a className="primary" href={primary}>
      <div>
        <span className="badge">В работе</span>
        <h2>Заявка № {o.number}</h2>
        <p>
          Подобрано{" "}
          <strong>
            {o.processedCount} из {o.totalCount}
          </strong>{" "}
          позиций
        </p>
        <p>Уточняем цену и наличие тройника DN160/110.</p>
        <span className="action">
          Открыть заявку <ArrowRight size={17} />
        </span>
      </div>
      <img src="./parcels.svg" alt="" />
    </a>
  );
  const bill = (
    <article className="accountBill">
      <div className="billhead">
        Предварительный итог <span className="badge unpaid">Не оплачено</span>
      </div>
      <b>{money(o.totalKopecks)}</b>
      <p>Счёт за 9 позиций. После подбора последней сумма может измениться.</p>
      <Invoice order={o} />
    </article>
  );
  const show = (text: string, items: Item[]) =>
    [text, ...items.map((i) => i.clientName + " " + (i.supplierName ?? ""))]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const filtered = orders.filter(
    (h) =>
      (!filter || h.stage === filter) &&
      show(h.number + " " + h.title, h.items),
  );
  const visibleDrafts = drafts.filter(
    (d) =>
      (!filter || filter === 1) &&
      show(
        d.id,
        o.items.filter((i) => d.quantities[i.id]),
      ),
  );
  let content;
  if (page === "order" && num === o.number) content = <Detail order={o} />;
  else if (page === "order" && current) {
    const shipped = current.stage === 4;
    const scene = {
      ...scenario(o, current.stage),
      items: current.items,
      count: current.items.length,
      missing: 0,
    };
    content = (
      <main className="wrap">
        <a className="back" href="#orders">
          ← Все заявки
        </a>
        <div className="heading">
          <h1>Заявка № {num}</h1>
          <span className="badge">{shipped ? "Отгружена" : "В сборке"}</span>
        </div>
        <article className="panel history">
          <h2>{current.title}</h2>
          <p>
            {shipped
              ? "Заказ передан перевозчику."
              : "Готовим товары к отгрузке."}{" "}
            Пример заявки без PDF.
          </p>
          <h3>Оплачено · {money(total(current.items))}</h3>
          <a className="action" href={"#new/" + num}>
            Повторить заявку
          </a>
        </article>
        <Products scene={scene} />
      </main>
    );
  } else if (page === "profile")
    content = (
      <Profile
        payer={o.payer}
        initial={profile}
        save={(p) => update({ profile: p })}
      />
    );
  else if (page === "documents")
    content = (
      <main className="wrap">
        <div className="heading">
          <h1>Документы</h1>
        </div>
        <article className="panel document">
          <i>
            <FileText />
          </i>
          <div>
            <h2>Счёт № {o.invoice.number}</h2>
            <a className="back" href={primary}>
              Заявка № {o.number}
            </a>
            <p>{o.invoice.note}</p>
          </div>
          <b>{money(o.totalKopecks)}</b>
          <Invoice order={o} />
        </article>
      </main>
    );
  else if (page === "favorites")
    content = (
      <main className="wrap">
        <div className="heading">
          <h1>Избранное</h1>
          {favorites.length > 0 && (
            <a className="action" href="#new/favorites">
              <Plus size={17} /> Создать заявку
            </a>
          )}
        </div>
        <div className="cards">
          {o.items
            .filter((i) => favorites.includes(i.id))
            .map((i) => (
              <article className="panel" key={i.id}>
                <div className="billhead">
                  <i>
                    <Package size={19} />
                  </i>
                  <Favorite id={i.id} />
                </div>
                <small>{i.supplierSku}</small>
                <h3>{i.supplierName}</h3>
                <p>{i.shippingEta}</p>
                <strong>
                  {money(i.unitPriceKopecks!)} / {i.unit}
                </strong>
                <a className="back" href={primary}>
                  К заявке № {o.number} →
                </a>
              </article>
            ))}
        </div>
        {!favorites.length && (
          <article className="panel">
            <h2>Пока нет избранных товаров</h2>
            <p>Нажмите на сердце рядом с предложением поставщика.</p>
            <a className="back" href={primary}>
              Открыть заявку →
            </a>
          </article>
        )}
      </main>
    );
  else if (page === "new" || (page === "draft" && draft)) {
    const items =
      num === "favorites"
        ? o.items.filter((i) => favorites.includes(i.id))
        : (current?.items ?? []);
    content = (
      <Editor
        key={route}
        items={o.items}
        initial={
          draft?.quantities ??
          Object.fromEntries(items.map((i) => [i.id, i.quantity]))
        }
        editing={!!draft}
        save={(quantities) => {
          update({
            drafts: [
              { id: draft?.id ?? Date.now().toString(), quantities },
              ...drafts.filter((d) => d.id !== draft?.id),
            ],
          });
          setFilter(1);
          setQuery("");
          location.hash = "orders";
        }}
        remove={() => {
          update({ drafts: drafts.filter((d) => d.id !== draft?.id) });
          setFilter(0);
          location.hash = "orders";
        }}
      />
    );
  } else
    content = (
      <main className="wrap">
        <div className="heading">
          <h1>Мои заявки</h1>
          <a className="action" href="#new">
            <Plus size={18} />
            Новая заявка
          </a>
        </div>
        <div className="summary">
          {main}
          {bill}
        </div>
        <article className="products">
          <div className="toolbar">
            <h2>История заявок</h2>
            <div className="filters">
              {[
                [0, "Все"],
                [3, "В сборке"],
                [4, "Отгружены"],
                [1, "Черновики"],
              ].map(([n, label]) => (
                <button
                  key={n}
                  aria-pressed={filter === n}
                  onClick={() => setFilter(+n)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="search">
              <Search size={16} />
              <input
                type="search"
                aria-label="Поиск по истории"
                placeholder="Номер или товар"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          {visibleDrafts.map((d) => (
            <a className="entry" key={d.id} href={"#draft/" + d.id}>
              <i>
                <FileText />
              </i>
              <div>
                <b>Черновик от {new Date(+d.id).toLocaleDateString("ru")}</b>
                <p>
                  {o.items
                    .filter((i) => d.quantities[i.id])
                    .map((i) => i.clientName)
                    .join(", ")}
                </p>
              </div>
              <span className="badge">Черновик</span>
              <strong>Редактировать</strong>
              <ChevronRight />
            </a>
          ))}
          {filtered.map((h) => (
            <a className="entry" key={h.number} href={"#order/" + h.number}>
              <i>
                <Package />
              </i>
              <div>
                <b>
                  № {h.number} · {h.title}
                </b>
                <p>{h.items.length} позиции · Демо</p>
              </div>
              <span className={"badge " + (h.stage === 4 ? "grey" : "")}>
                {h.stage === 4 ? "Отгружена" : "В сборке"}
              </span>
              <strong>
                {money(total(h.items))}
                <small>Оплачено</small>
              </strong>
              <ChevronRight />
            </a>
          ))}
          {!filtered.length && !visibleDrafts.length && (
            <p className="empty">
              {filter === 1 && !query
                ? "У вас пока нет черновиков"
                : "Заявки не найдены"}
            </p>
          )}
        </article>
      </main>
    );
  return (
    <Saved.Provider value={saved}>
      <header>
        <div className="wrap">
          <a href="#orders" className="brand">
            <img width="34" src="./logo.svg" alt="" />
            СнабКонтур
          </a>
          <nav>
            {nav.map(([k, label, Icon]) => (
              <a
                key={k}
                href={"#" + k}
                aria-current={active === k ? "page" : undefined}
              >
                <Icon size={17} />
                {label}
                {k === "favorites" && favorites.length > 0 && (
                  <em>{favorites.length}</em>
                )}
              </a>
            ))}
          </nav>
          <a href="#profile" className="payer">
            <i>
              <Building2 size={18} />
            </i>
            <span>{profile.name || o.payer.name}</span>
          </a>
        </div>
      </header>
      {warning && (
        <p role="alert" className="wrap">
          Хранилище браузера недоступно. Изменения действуют до перезагрузки.
        </p>
      )}
      {content}
    </Saved.Provider>
  );
}
function Invoice({ order }: { order: Order }) {
  return (
    <a
      className="download"
      href={"./api/" + order.invoice.filename}
      download={order.invoice.filename}
    >
      <Download size={18} />
      Скачать счёт <span>PDF</span>
    </a>
  );
}
function Profile({
  payer: p,
  initial,
  save,
}: {
  payer: Order["payer"];
  initial: Local["profile"];
  save: (v: Local["profile"]) => void;
}) {
  const [status, setStatus] = useState("");
  return (
    <main className="wrap">
      <div className="heading">
        <h1>Профиль</h1>
      </div>
      <div className="columns">
        <article className="panel">
          <h2>Контактное лицо</h2>
          <p>Изменения сохраняются только в этом браузере.</p>
          <form
            onChange={() => setStatus("")}
            onSubmit={(e) => {
              e.preventDefault();
              const result = profileSchema.safeParse(
                Object.fromEntries(new FormData(e.currentTarget)),
              );
              if (!result.success)
                return setStatus("Проверьте контактные данные");
              save(result.data);
              setStatus("Изменения сохранены");
            }}
          >
            <label>
              Имя и фамилия
              <input name="name" maxLength={80} defaultValue={initial.name} />
            </label>
            <label>
              Электронная почта
              <input
                type="email"
                name="email"
                required
                defaultValue={initial.email}
              />
            </label>
            <label>
              Телефон
              <input
                type="tel"
                name="phone"
                maxLength={30}
                defaultValue={initial.phone}
              />
            </label>
            <button className="action">Сохранить</button>
            <p role="status">{status}</p>
          </form>
        </article>
        <article className="panel">
          <h2>Реквизиты плательщика</h2>
          <h3>{p.name}</h3>
          <dl>
            {Object.entries({
              ИНН: p.inn,
              КПП: p.kpp,
              Адрес: p.address,
              "Эл. почта": p.email,
            }).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <p>{p.note}</p>
          <a className="back" href="#documents">
            Мои документы →
          </a>
        </article>
      </div>
    </main>
  );
}
function Editor({
  items,
  initial,
  editing,
  save,
  remove,
}: {
  items: Item[];
  initial: Record<string, number>;
  editing: boolean;
  save: (v: Record<string, number>) => void;
  remove: () => void;
}) {
  const [qty, setQty] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const selected = items.filter((i) => qty[i.id] > 0);
  return (
    <main className="wrap">
      <a className="back" href="#orders">
        ← Все заявки
      </a>
      <div className="heading">
        <h1>{editing ? "Черновик" : "Новая заявка"}</h1>
      </div>
      <form
        className="panel editor"
        onSubmit={(e) => {
          e.preventDefault();
          save(Object.fromEntries(selected.map((i) => [i.id, qty[i.id]])));
        }}
      >
        <h2>Товары из прошлых заявок</h2>
        <p>
          Укажите количество для нужных товаров. Черновик останется в браузере
          без отправки поставщику.
        </p>
        {items.map((i) => (
          <label key={i.id}>
            {i.clientName}
            <input
              type="number"
              min="0"
              max="9999"
              placeholder="0"
              value={qty[i.id] ?? ""}
              onChange={(e) => setQty({ ...qty, [i.id]: +e.target.value })}
            />
            {i.unit}
          </label>
        ))}
        <button className="action" disabled={!selected.length}>
          <Check size={18} />
          Сохранить черновик ({selected.length})
        </button>
        {editing && (
          <button
            type="button"
            className="remove"
            onClick={() => (confirm ? remove() : setConfirm(true))}
          >
            {confirm ? "Подтвердить удаление" : "Удалить черновик"}
          </button>
        )}
      </form>
    </main>
  );
}
