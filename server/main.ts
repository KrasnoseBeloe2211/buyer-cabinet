import "reflect-metadata";
import { Controller, Get, Module, StreamableFile } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { readFileSync, createReadStream } from "node:fs";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { accountSchema, orderSchema } from "../contract";

const order = orderSchema.parse(
  JSON.parse(readFileSync("data/order.json", "utf8")),
);
const account = accountSchema.parse({
  order,
  history: [
    {
      number: "853821",
      title: "Отводы и соединительные муфты",
      ids: [3, 4, 6],
      stage: 3,
    },
    {
      number: "852704",
      title: "Комплектующие для канализации",
      ids: [5, 7, 9],
      stage: 4,
    },
    {
      number: "851993",
      title: "Трубы для наружных сетей",
      ids: [1, 2, 8],
      stage: 4,
    },
  ],
});
@Controller("api")
class OrdersController {
  @Get("account.json") getAccount() {
    return account;
  }
  @Get("order.json") getOrder() {
    return order;
  }
  @Get("invoice-demo.pdf") download() {
    return new StreamableFile(
      createReadStream("data/" + order.invoice.filename),
      {
        type: "application/pdf",
        disposition: 'attachment; filename="invoice-demo.pdf"',
      },
    );
  }
}
@Module({ controllers: [OrdersController] })
class AppModule {}
async function main() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.useStaticAssets(resolve("dist"));
  if (!process.argv.includes("--export")) {
    await app.listen(Number(process.env.PORT ?? 3000), "0.0.0.0");
    return;
  }
  // Pages serves the same responses, including the original PDF bytes.
  await app.listen(0, "127.0.0.1");
  try {
    await cp("dist", "pages", { recursive: true });
    await mkdir("pages/api", { recursive: true });
    for (const file of ["account.json", "order.json", order.invoice.filename]) {
      const response = await fetch((await app.getUrl()) + "/api/" + file);
      if (!response.ok) throw Error("Export failed: " + file);
      await writeFile(
        "pages/api/" + file,
        Buffer.from(await response.arrayBuffer()),
      );
    }
  } finally {
    await app.close();
  }
}
void main();
