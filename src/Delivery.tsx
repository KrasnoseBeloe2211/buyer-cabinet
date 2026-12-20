import { useState, useRef, useEffect, type ReactNode } from "react";
import { MapPin, Pencil, Trash2, Plus, X, Building2 } from "lucide-react";
import { z } from "zod";
import gsap from "gsap";
import "./delivery.css";

export const payerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  inn: z.string().regex(/^\d{10}$/),
  kpp: z.string().regex(/^\d{9}$/),
  address: z.string().trim().min(5).max(240),
  email: z.email(),
});
const address = z.string().trim().min(5).max(240);
export const detailsSchema = z.object({
  payer: payerSchema,
  destination: address.nullable(),
});
export const settingsSchema = detailsSchema.extend({
  addresses: z.array(address),
});
type Settings = z.infer<typeof settingsSchema>;
type Details = z.infer<typeof detailsSchema>;

function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.from(dialog, {
        opacity: 0,
        y: 14,
        duration: 0.22,
        clearProps: "opacity,transform",
      });
      const labels = dialog.querySelectorAll("label");
      if (labels.length)
        gsap.from(labels, {
          opacity: 0,
          x: -8,
          stagger: 0.035,
          duration: 0.28,
          clearProps: "opacity,transform",
        });
    });
    return () => {
      mm.revert();
      dialog.close();
    };
  }, []);
  return (
    <dialog
      className="settingsDialog"
      ref={ref}
      aria-label={title}
      onCancel={close}
    >
      <section>
        <button className="close" aria-label="Закрыть" onClick={close}>
          <X size={20} />
        </button>
        <h2>{title}</h2>
        {children}
      </section>
    </dialog>
  );
}

export function OrderDetails({ details }: { details: Details }) {
  return (
    <article className="panel settings">
      <h2>Получение и оплата</h2>
      <h3>{details.destination ? "Доставка" : "Самовывоз"}</h3>
      {details.destination && <p>{details.destination}</p>}
      <h3>Плательщик</h3>
      <Company payer={details.payer} />
    </article>
  );
}
function Company({ payer: p }: { payer: Details["payer"] }) {
  return (
    <>
      <strong>{p.name}</strong>
      <dl>
        {Object.entries({
          ИНН: p.inn,
          КПП: p.kpp,
          "Юр. адрес": p.address,
          "Эл. почта": p.email,
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
export function Delivery({
  settings,
  save,
  profile = false,
}: {
  settings: Settings;
  save: (next: Settings) => void;
  profile?: boolean;
}) {
  const [edit, setEdit] = useState<"payer" | "new" | number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const [error, setError] = useState("");
  const { payer, addresses, destination } = settings;
  function close() {
    setEdit(null);
    setError("");
    setDeleting(null);
  }
  function choose(destination: string | null) {
    save({ ...settings, destination });
  }
  function commit(data: FormData) {
    if (edit === "payer") {
      const result = payerSchema.safeParse(Object.fromEntries(data));
      if (!result.success)
        return setError(
          "Проверьте реквизиты. Заполните все поля, включая ИНН из 10 цифр и КПП из 9 цифр.",
        );
      save({ ...settings, payer: result.data });
    } else {
      const result = address.safeParse(data.get("destination"));
      if (!result.success)
        return setError("Укажите населённый пункт, улицу и дом.");
      const value = result.data;
      if (
        addresses.some(
          (a, i) => i !== edit && a.toLowerCase() === value.toLowerCase(),
        )
      )
        return setError("Этот адрес уже сохранён.");
      const next =
        edit === "new"
          ? [...addresses, value]
          : addresses.map((a, i) => (i === edit ? value : a));
      save({
        ...settings,
        addresses: next,
        destination:
          edit === "new" ||
          (typeof edit === "number" && addresses[edit] === destination)
            ? value
            : destination,
      });
    }
    close();
  }
  const company = (
    <article className="panel settings">
      <h2>
        <Building2 size={20} />
        Реквизиты плательщика
      </h2>
      <Company payer={payer} />
      <button className="editLink" onClick={() => setEdit("payer")}>
        <Pencil size={16} />
        Изменить реквизиты
      </button>
      <p>
        Изменения применяются к новым заявкам. Выставленные счета сохраняют
        прежние данные.
      </p>
    </article>
  );
  const delivery = (
    <article className="panel settings">
      <h2>
        <MapPin size={20} />
        {profile ? "Адреса доставки" : "Способ получения"}
      </h2>
      <p>
        {profile
          ? "Выберите вариант по умолчанию для новых заявок."
          : "Стоимость доставки уточнит менеджер."}
      </p>
      <div role="radiogroup" aria-label="Способ получения">
        {[null, ...addresses].map((a, i) => (
          <div className="addressRow" key={a ?? "pickup"}>
            <label>
              <input
                type="radio"
                name="delivery"
                checked={destination === a}
                onChange={() => choose(a)}
              />
              <span>{a ?? "Самовывоз"}</span>
            </label>
            {a && (
              <>
                <button
                  aria-label="Изменить адрес"
                  onClick={() => setEdit(i - 1)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  aria-label="Удалить адрес"
                  onClick={() => setDeleting(i - 1)}
                >
                  <Trash2 size={16} />
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      <button className="editLink" onClick={() => setEdit("new")}>
        <Plus size={17} />
        Добавить адрес
      </button>
    </article>
  );
  return (
    <>
      {profile ? (
        <>
          {company}
          {delivery}
        </>
      ) : (
        <>
          {delivery}
          {company}
        </>
      )}
      {edit !== null && (
        <Modal
          title={
            edit === "payer"
              ? "Изменить реквизиты"
              : edit === "new"
                ? "Добавить адрес"
                : "Изменить адрес"
          }
          close={close}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commit(new FormData(e.currentTarget));
            }}
            onChange={() => setError("")}
          >
            {edit === "payer" ? (
              <>
                <label>
                  Название организации
                  <input
                    name="name"
                    defaultValue={payer.name}
                    maxLength={120}
                    minLength={2}
                    required
                  />
                </label>
                <div className="tax">
                  <label>
                    ИНН
                    <input
                      name="inn"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      title="10 цифр"
                      defaultValue={payer.inn}
                      required
                    />
                  </label>
                  <label>
                    КПП
                    <input
                      name="kpp"
                      inputMode="numeric"
                      pattern="[0-9]{9}"
                      title="9 цифр"
                      defaultValue={payer.kpp}
                      required
                    />
                  </label>
                </div>
                <label>
                  Юридический адрес
                  <input
                    name="address"
                    defaultValue={payer.address}
                    minLength={5}
                    maxLength={240}
                    required
                  />
                </label>
                <label>
                  Почта для счетов
                  <input
                    name="email"
                    type="email"
                    defaultValue={payer.email}
                    required
                  />
                </label>
              </>
            ) : (
              <label>
                Адрес доставки
                <textarea
                  name="destination"
                  placeholder="Город, улица, дом, офис или склад"
                  rows={3}
                  defaultValue={typeof edit === "number" ? addresses[edit] : ""}
                  minLength={5}
                  maxLength={240}
                  required
                />
              </label>
            )}
            <p>
              Учебный кабинет. Используйте вымышленные данные. Они сохраняются в
              этом браузере.
            </p>
            {error && <p role="alert">{error}</p>}
            <button className="action">
              {edit === "payer" ? "Сохранить реквизиты" : "Сохранить адрес"}
            </button>
          </form>
        </Modal>
      )}
      {deleting !== null && (
        <Modal title="Удалить адрес?" close={close}>
          <p>{addresses[deleting]}</p>
          {addresses[deleting] === destination && (
            <p>По умолчанию будет выбран самовывоз.</p>
          )}
          <button
            className="action"
            onClick={() => {
              save({
                ...settings,
                addresses: addresses.filter((_, i) => i !== deleting),
                destination:
                  destination === addresses[deleting] ? null : destination,
              });
              close();
            }}
          >
            Удалить
          </button>
        </Modal>
      )}
    </>
  );
}
