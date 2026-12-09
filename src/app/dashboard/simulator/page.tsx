import type { Metadata } from "next";

import { AuthGuard } from "@/components/auth-guard";
import { SimulatorLab } from "@/components/simulator/SimulatorLab";
import {
  crossSubnetTopology,
  sameSubnetTopology,
  sandboxStarterTopology,
} from "@/lib/simulator/topologies";

export const metadata: Metadata = {
  title: "Simulator",
};

export default function SimulatorPage() {
  return (
    <AuthGuard>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-1.5">
          <p className="text-sm font-medium text-primary">
            Visual network simulator
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            See the network think
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Press <strong>Send Ping</strong> and watch the packet travel from
            hop to hop. The inspector on the side shows every header on each
            step — watch the MAC addresses change at routers while the IP
            addresses never do.
          </p>
        </header>

        <div className="flex flex-col gap-12">
          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold">
                Lab 1 — Same network (one switch)
              </h2>
              <p className="text-sm text-muted-foreground">
                Two computers on one switch: the ping first asks &quot;who has
                this address?&quot; with ARP, then the echo request travels and
                comes back.
              </p>
            </div>
            <SimulatorLab
              topology={sameSubnetTopology}
              sourceId="pc-a"
              destinationId="pc-b"
            />
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold">
                Lab 2 — Different networks (two routers)
              </h2>
              <p className="text-sm text-muted-foreground">
                The ping crosses two routers. Count how many times the MAC
                addresses change — and notice the IP addresses never move.
              </p>
            </div>
            <SimulatorLab
              topology={crossSubnetTopology}
              sourceId="pc-a"
              destinationId="pc-b"
            />
          </div>

          <div className="flex flex-col gap-4">
            <div>
              <h2 className="text-lg font-semibold">Free Build Sandbox</h2>
              <p className="text-sm text-muted-foreground">
                Build your own network. Drag devices from the toolbox, connect
                them with cables, set IP addresses, and send a ping. If it
                breaks, the narration tells you why.
              </p>
            </div>
            <SimulatorLab
              topology={sandboxStarterTopology}
              sourceId="pc-a"
              destinationId="pc-b"
              editable
            />
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
