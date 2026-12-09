"use client";

import { useSyncExternalStore } from "react";
import { Dices } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Device } from "@/lib/simulator/types";

/** Small SSR-safe media query hook via useSyncExternalStore. */
function useMediaQuery(query: string): boolean {
  const subscribe = (onChange: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  };
  const getSnapshot = () => window.matchMedia(query).matches;
  const getServerSnapshot = () => false;
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Locally-administered random MAC: 02:xx:xx:xx:xx:xx */
function randomMac(): string {
  const byte = () =>
    Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, "0");
  return `02:${byte()}:${byte()}:${byte()}:${byte()}:${byte()}`;
}

export interface DeviceConfigSheetProps {
  /** The device being configured — null closes the sheet. */
  device: Device | null;
  /** Every change is applied to the Topology immediately. */
  onDeviceChange: (device: Device) => void;
  onClose: () => void;
}

/**
 * Sandbox configuration drawer: right-side sheet on desktop, bottom sheet on
 * mobile. Fields depend on the device kind (simple English labels), plus a
 * "Generate Random MAC" button. Edits are applied to the Topology instantly.
 */
export function DeviceConfigSheet({
  device,
  onDeviceChange,
  onClose,
}: DeviceConfigSheetProps) {
  const isMobile = useMediaQuery("(max-width: 639px)");

  const update = (patch: Partial<Device>) => {
    if (device) onDeviceChange({ ...device, ...patch });
  };

  return (
    <Sheet open={device !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={isMobile ? "bottom" : "right"}
        className="w-full overflow-y-auto sm:max-w-md"
        aria-label="Device settings"
      >
        {device && (
          <>
            <SheetHeader>
              <SheetTitle>Configure {device.name || "device"}</SheetTitle>
              <SheetDescription>
                {device.kind === "switch"
                  ? "Switches forward frames by MAC address — no IP needed here. Give it a name and you are done."
                  : "Your changes are saved to the canvas right away."}
              </SheetDescription>
            </SheetHeader>

            <div className="mt-4 space-y-4 px-4 pb-6 sm:px-0">
              <div className="space-y-1.5">
                <Label htmlFor="device-name">Name</Label>
                <Input
                  id="device-name"
                  value={device.name}
                  onChange={(e) => update({ name: e.target.value })}
                  placeholder="PC-A"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="device-mac">MAC Address</Label>
                <div className="flex gap-2">
                  <Input
                    id="device-mac"
                    value={device.mac}
                    onChange={(e) => update({ mac: e.target.value })}
                    placeholder="02:1a:2b:3c:4d:5e"
                    className="font-mono"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="shrink-0 gap-1.5"
                    onClick={() => update({ mac: randomMac() })}
                  >
                    <Dices className="size-4" aria-hidden />
                    Generate
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Generate Random MAC — each device needs its own address.
                </p>
              </div>

              {device.kind === "pc" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="device-ip">IP Address</Label>
                    <Input
                      id="device-ip"
                      value={device.ip ?? ""}
                      onChange={(e) =>
                        update({ ip: e.target.value || undefined })
                      }
                      placeholder="192.168.1.10"
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="device-mask">
                      Subnet Mask (e.g., 255.255.255.0)
                    </Label>
                    <Input
                      id="device-mask"
                      value={device.subnetMask ?? ""}
                      onChange={(e) =>
                        update({ subnetMask: e.target.value || undefined })
                      }
                      placeholder="255.255.255.0"
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="device-gateway">
                      Default Gateway (optional)
                    </Label>
                    <Input
                      id="device-gateway"
                      value={device.defaultGateway ?? ""}
                      onChange={(e) =>
                        update({ defaultGateway: e.target.value || undefined })
                      }
                      placeholder="192.168.1.1"
                      className="font-mono"
                    />
                  </div>
                </>
              )}

              {device.kind === "router" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="device-ip">Interface IP</Label>
                    <Input
                      id="device-ip"
                      value={device.ip ?? ""}
                      onChange={(e) =>
                        update({ ip: e.target.value || undefined })
                      }
                      placeholder="192.168.1.1"
                      className="font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="device-mask">
                      Subnet Mask (e.g., 255.255.255.0)
                    </Label>
                    <Input
                      id="device-mask"
                      value={device.subnetMask ?? ""}
                      onChange={(e) =>
                        update({ subnetMask: e.target.value || undefined })
                      }
                      placeholder="255.255.255.0"
                      className="font-mono"
                    />
                  </div>
                </>
              )}

              {device.kind === "switch" && (
                <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
                  <p>
                    <span className="font-medium text-foreground">
                      Why no IP?
                    </span>{" "}
                    A switch works at Layer 2 — it only needs the MAC
                    addresses printed above to forward frames.
                  </p>
                </div>
              )}

              <Button type="button" variant="secondary" onClick={onClose}>
                Done
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
