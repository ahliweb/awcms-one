/**
 * net.ts — free host ports, for anything that needs to bind one (the check-cms Postgres container, a template leg's
 * stub CMS, the two servers of a browser leg), and a network of its own for a command that the host's may not disturb
 * (the browser of a browser leg).
 */
import { once } from "node:events";
import { type AddressInfo, createServer } from "node:net";
import { run } from "./exec.ts";

export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (address && typeof address === "object") {
        const port = address.port;
        server.close(() => resolve(port));
      } else {
        server.close(() => reject(new Error("could not determine a free port")));
      }
    });
  });
}

/** `count` different free ports: each stays taken until all of them are known. */
export async function freePorts(count: number): Promise<number[]> {
  const servers = await Promise.all(
    Array.from({ length: count }, async () => {
      const server = createServer();
      server.listen(0, "127.0.0.1");
      await once(server, "listening");
      return server;
    })
  );
  const ports = servers.map((server) => (server.address() as AddressInfo).port);
  await Promise.all(servers.map((server) => once(server.close(), "close")));
  return ports;
}

/** A loopback, and one interface that leads nowhere: with a loopback alone a browser calls itself offline. */
const SET_UP = 'ip link set lo up && ip link add ci0 type dummy && ip addr add 192.0.2.2/24 dev ci0 && ip link set ci0 up && exec "$@"';
const OWN_NETWORK = ["unshare", "--user", "--map-current-user", "--keep-caps", "--net", "--", "sh", "-c", SET_UP, "sh"];

/**
 * The command in a network of its own, or as it is where the host does not let a user make one (it takes Linux,
 * `unshare` and `ip`). There is no way out of that network.
 *
 * A browser drops the requests that wait for a connection when an address appears on the host or goes away
 * (`net::ERR_NETWORK_CHANGED`), and every container that starts or stops on the CI server does that (issue #756).
 */
export async function inOwnNetwork(command: string[], env: Record<string, string | undefined> = process.env): Promise<string[]> {
  try {
    const probe = await run([...OWN_NETWORK, "true"], { env });
    return probe.exitCode === 0 ? [...OWN_NETWORK, ...command] : command;
  } catch {
    return command; // The host has no `unshare`.
  }
}
