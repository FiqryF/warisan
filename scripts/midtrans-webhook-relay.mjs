import { createServer, request } from "node:http";
import process from "node:process";

const webhookPath = "/api/v1/payments/midtrans/webhook";

createServer((incoming, outgoing) => {
  if (incoming.method !== "POST" || incoming.url !== webhookPath) {
    outgoing.writeHead(404).end();
    return;
  }

  const upstream = request(
    {
      hostname: "127.0.0.1",
      port: 3000,
      method: "POST",
      path: webhookPath,
      headers: {
        "content-type": incoming.headers["content-type"] ?? "application/json",
      },
      timeout: 30_000,
    },
    (response) => {
      process.stdout.write(
        `Midtrans Sandbox webhook HTTP ${response.statusCode}\n`,
      );
      outgoing.writeHead(response.statusCode ?? 502, {
        "content-type": response.headers["content-type"] ?? "application/json",
      });
      response.pipe(outgoing);
    },
  );
  upstream.on("timeout", () => upstream.destroy());
  upstream.on("error", () => {
    if (outgoing.headersSent) outgoing.destroy();
    else outgoing.writeHead(502).end();
  });
  incoming.on("error", () => upstream.destroy());
  incoming.pipe(upstream);
}).listen(3097, "127.0.0.1", () => {
  process.stdout.write("Midtrans webhook relay listening on 127.0.0.1:3097\n");
});
