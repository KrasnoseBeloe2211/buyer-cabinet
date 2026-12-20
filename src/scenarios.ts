import type { Order } from "../contract";
export const scenes = [
  "Заявка получена",
  "Подбор товаров",
  "Предложение",
  "Счёт оплачен",
  "Товары отгружены",
];
export const stages = [
  "Заявка принята",
  "Подбор товаров",
  "Предложение",
  "Отгрузка",
];
export function scenario(o: Order, id: number) {
  const received = id === 0,
    final = id >= 2,
    paid = id >= 3 || (id === 1 && o.paymentStatus === "paid");
  const count = received ? 0 : o.processedCount;
  const missing = o.totalCount - count;
  const items = received
    ? o.items.map((i) => ({
        ...i,
        status: "pending" as const,
        supplierName: null,
        supplierSku: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
        shippingEta: null,
      }))
    : o.items;
  const message = [
    "Проверяем список. Затем подберём товары и уточним цены. Пока от вас ничего не требуется.",
    "Уточняем цену и наличие последней позиции. Пока от вас ничего не требуется.",
    "Тройник DN160/110 недоступен. Проверьте предложение на 9 позиций. Следующий шаг — оплата учебного счёта.",
    "Оплату получили. Готовим 9 позиций к отгрузке. Тройник DN160/110 в заказ не вошёл.",
    "Передали 9 позиций перевозчику. При получении сверьте товары со счётом.",
  ][id];
  return {
    items,
    count,
    missing,
    received,
    final,
    paid,
    message,
    step: [0, 1, 2, 2, 3][id],
    title: [
      "Заявка принята",
      "Подбираем товары",
      "Предложение готово",
      "Готовим к отгрузке",
      "Товары отгружены",
    ][id],
  };
}
export type Scene = ReturnType<typeof scenario>;
