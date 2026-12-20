import "reflect-metadata";
import { Controller, Get, Module, StreamableFile } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { readFileSync, createReadStream } from "node:fs";
import { cp, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { orderSchema } from "../contract";

const order = orderSchema.parse(
  JSON.parse(readFileSync("data/order.json", "utf8")),
);
@Controller("api")
class OrdersController {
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
    for (const file of ["order.json", order.invoice.filename]) {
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
