import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import gsap from "gsap";
import {
  Building2,
  ChevronDown,
  SlidersHorizontal,
  Download,
  Check,
  Search,
  FileText,
  Truck,
  X,
  ClipboardCheck,
  Info,
  Clock3,
  CornerDownRight,
} from "lucide-react";
import { orderSchema, type Order } from "../contract";
import { scenario, scenes, stages, type Scene } from "./scenarios";
import "@fontsource-variable/inter";
import "./style.css";

const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const money = (n: number) => format.format(n / 100) + " ₽";
function App() {
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState(false);
  useEffect(() => {
    axios
      .get("./api/order.json", { timeout: 15000 })
      .then((r) => setOrder(orderSchema.parse(r.data)))
      .catch(() => setError(true));
  }, []);
  if (!order)
    return (
      <main role="status">
        {error ? (
          <>
            <p>Не удалось загрузить заявку.</p>
            <button onClick={() => location.reload()}>Повторить</button>
          </>
        ) : (
          "Загружаем заявку…"
        )}
      </main>
    );
  return <Cabinet order={order} />;
}
function Cabinet({ order: o }: { order: Order }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [id, setId] = useState(1);
  const s = scenario(o, id);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".summary article", {
        opacity: 0,
        y: 8,
        duration: 0.32,
        stagger: 0.05,
      });
      gsap.from(".art", { x: 14, duration: 0.55, ease: "power2.out" });
      gsap.from(".step svg", { scale: 0.65, duration: 0.3, stagger: 0.06 });
    });
    return () => ctx.revert();
  }, [id]);
  const p = o.payer;
  return (
    <>
      <header>
        <div className="wrap">
          <div className="brand">
            <img width="34" src="./logo.svg" alt="" />
            СнабКонтур
          </div>
          <span className="subtitle">Кабинет покупателя</span>
          <button
            className="payer"
            onClick={() => dialog.current?.showModal()}
            aria-label="Реквизиты плательщика"
          >
            <i>
              <Building2 size={19} />
            </i>
            <span>{p.name}</span>
            <ChevronDown size={16} />
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="heading">
          <h1>Заявка № {o.number}</h1>
          <span className={"badge " + (id === 4 ? "done" : "")}>
            {
              [
                "Принята",
                "В работе",
                "На согласовании",
                "В сборке",
                "Отгружена",
              ][id]
            }
          </span>
          <label className="demo">
            <SlidersHorizontal size={16} /> Демо-режим <ChevronDown size={15} />
            <select
              aria-label="Демо-режим"
              value={id}
              onChange={(e) => setId(Number(e.target.value))}
            >
              {scenes.map((v, k) => (
                <option value={k} key={v}>
                  {v}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="summary" aria-live="polite">
          <article className="status">
            <img className="art" src="./parcels.svg" alt="" />
            <h2>{s.title}</h2>
            <p className="progress">
              Подобрано{" "}
              <strong>
                {s.count} из {o.totalCount}
              </strong>{" "}
              позиций
            </p>
            <p className="message">{s.message}</p>
            <div className="steps">
              {[ClipboardCheck, Search, FileText, Truck].map((Icon, k) => {
                const complete = k < s.step || id === 4;
                return (
                  <div
                    key={k}
                    aria-current={k === s.step ? "step" : undefined}
                    className={
                      "step " +
                      (complete ? "complete" : k === s.step ? "active" : "")
                    }
                  >
                    <i>
                      {complete ? (
                        <Check size={19} strokeWidth={2.6} />
                      ) : (
                        <Icon size={18} />
                      )}
                    </i>
                    {stages[k]}
                  </div>
                );
              })}
            </div>
          </article>
          <article className="bill">
            <div className="billhead">
              {s.final ? "Сумма счёта" : "Предварительный итог"}
              {!s.received && (
                <span className={"badge " + (s.paid ? "" : "unpaid")}>
                  {s.paid ? "Оплачено" : "Не оплачено"}
                </span>
              )}
            </div>
            <b>{s.received ? "Ожидаем цены" : money(o.totalKopecks)}</b>
            <p>
              {s.received
                ? "Сумма появится после подбора товаров."
                : s.final
                  ? "В счёте 9 позиций. Тройник DN160/110 исключён."
                  : "Сумма за 9 позиций. Итог может измениться после подбора последней."}
            </p>
            {!s.received ? (
              <a
                className="download"
                href={"./api/" + o.invoice.filename}
                download={o.invoice.filename}
              >
                <Download size={19} />
                Скачать счёт <span>PDF</span>
              </a>
            ) : (
              <div className="waiting">Готовим счёт</div>
            )}
          </article>
        </div>
        <Products key={id} scene={s} />
        <footer>
          <button onClick={() => dialog.current?.showModal()}>
            <Building2 size={16} />
            Реквизиты плательщика
          </button>
          <span>
            <Info size={15} />
            Учебный счёт. Не для реальных платежей.
          </span>
        </footer>
      </main>
      <dialog
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
        aria-label="Реквизиты плательщика"
      >
        <section>
          <button
            className="close"
            aria-label="Закрыть"
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <h2>Плательщик</h2>
          <h3>{p.name}</h3>
          <dl>
            {Object.entries({
              ИНН: p.inn,
              КПП: p.kpp,
              Адрес: p.address,
              "Эл. почта": p.email,
            }).map(([k, v]) => (
              <React.Fragment key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </React.Fragment>
            ))}
          </dl>
          <p>{p.note}</p>
        </section>
      </dialog>
    </>
  );
}
function Products({ scene: s }: { scene: Scene }) {
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const rows = s.items.filter(
    (i) =>
      (filter === "all" || i.status === filter) &&
      [i.clientName, i.supplierName, i.supplierSku]
        .join(" ")
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  const pending = s.final ? "Нет в наличии" : "В подборе";
  return (
    <article className="products">
      <div className="toolbar">
        <h2>Состав заявки</h2>
        <div className="filters">
          {Object.entries({
            all: ["Все", s.items.length],
            matched: ["Подобраны", s.count],
            pending: [pending, s.missing],
          }).map(([k, [name, n]]) => (
            <button
              key={k}
              aria-pressed={filter === k}
              onClick={() => setFilter(k)}
            >
              {name} <span>{n}</span>
            </button>
          ))}
        </div>
        <label className="search">
          <Search size={17} />
          <input
            aria-label="Поиск по товарам"
            value={q}
            placeholder="Поиск по товарам"
            onChange={(e) => setQ(e.target.value)}
          />
          {q && (
            <button aria-label="Очистить" onClick={() => setQ("")}>
              <X size={15} />
            </button>
          )}
        </label>
      </div>
      <table>
        <thead>
          <tr>
            {[
              "№",
              "Ваша заявка",
              "Предложение поставщика",
              "Кол-во",
              "Цена",
              "Сумма",
              "Отгрузка",
            ].map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((i) => (
            <tr key={i.id}>
              <td>{i.id}</td>
              <td>{i.clientName}</td>
              <td>
                <div className="offer">
                  {i.supplierName ? (
                    <>
                      <CornerDownRight size={17} />
                      {i.supplierName}
                    </>
                  ) : (
                    <span className="pending">
                      <Clock3 size={15} />
                      {pending}
                    </span>
                  )}
                </div>
              </td>
              <td data-label="Кол-во">
                {i.quantity} {i.unit}
              </td>
              <td data-label="Цена">
                {i.unitPriceKopecks === null ? "—" : money(i.unitPriceKopecks)}
              </td>
              <td data-label="Сумма">
                {i.lineTotalKopecks === null ? "—" : money(i.lineTotalKopecks)}
              </td>
              <td data-label="Отгрузка">
                {i.shippingEta ? (
                  s.step === 3 ? (
                    "Отгружено"
                  ) : (
                    <>
                      {i.shippingEta.split(" ")[0].replace("-", "–")} раб.{" "}
                      {i.shippingEta.includes("дня") ? "дня" : "дней"}
                      <small>после оплаты</small>
                    </>
                  )
                ) : s.final ? (
                  "—"
                ) : (
                  "Уточняется"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <div className="empty">
          Товары не найдены{" "}
          <button
            onClick={() => {
              setFilter("all");
              setQ("");
            }}
          >
            Сбросить фильтры
          </button>
        </div>
      )}
    </article>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
