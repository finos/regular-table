// ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
// ░░░░░░░░░░▄▀░█▀▄░█▀▀░█▀▀░█░█░█░░░█▀█░█▀▄░░░░░▀█▀░█▀█░█▀▄░█░░░█▀▀░▀▄░░░░░░░░░░
// ░░░░░░░░░▀▄░░█▀▄░█▀▀░█░█░█░█░█░░░█▀█░█▀▄░▀▀▀░░█░░█▀█░█▀▄░█░░░█▀▀░░▄▀░░░░░░░░░
// ░░░░░░░░░░░▀░▀░▀░▀▀▀░▀▀▀░▀▀▀░▀▀▀░▀░▀░▀░▀░░░░░░▀░░▀░▀░▀▀░░▀▀▀░▀▀▀░▀░░░░░░░░░░░
// ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
// ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
// ┃  *  Copyright (c) 2020, the Regular Table Authors. This file is part   *  ┃
// ┃  *  of the Regular Table library, distributed under the terms of the   *  ┃
// ┃  *  [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). *  ┃
// ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

import { test, expect } from "@playwright/test";

test.describe("defineCustomElements", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/tests/blank.html");
    });

    test("the components entry point does not register on import", async ({
        page,
    }) => {
        const defined = await page.evaluate(async () => {
            await import("/dist/esm/components.js");
            return customElements.get("regular-table") !== undefined;
        });

        expect(defined).toBe(false);
    });

    test("the default entry point registers globally and shares its class with the components entry point", async ({
        page,
    }) => {
        const result = await page.evaluate(async () => {
            const auto = await import("/dist/esm/regular-table.js");
            const manual = await import("/dist/esm/components.js");
            manual.defineCustomElements();
            return {
                defined:
                    customElements.get("regular-table") ===
                    auto.RegularTableElement,
                shared: auto.RegularTableElement === manual.RegularTableElement,
            };
        });

        expect(result).toEqual({ defined: true, shared: true });
    });

    test("draws from a scoped registry without touching the global one", async ({
        page,
    }) => {
        test.skip(
            await page.evaluate(() => {
                try {
                    new CustomElementRegistry();
                    return false;
                } catch {
                    return true;
                }
            }),
        );

        const result = await page.evaluate(async () => {
            const lib = await import("/dist/esm/components.js");
            const registry = new CustomElementRegistry();
            lib.defineCustomElements(registry);
            lib.defineCustomElements(registry);
            const host = document.createElement("div");
            host.style.cssText = "position:absolute;inset:0";
            document.body.append(host);
            const root = host.attachShadow({
                mode: "open",
                customElementRegistry: registry,
            });

            root.innerHTML = "<regular-table></regular-table>";
            const table = root.querySelector("regular-table");
            table.setDataListener(async (x0, y0, x1, y1) => ({
                num_rows: 100,
                num_columns: 3,
                data: [0, 1, 2]
                    .slice(x0, x1)
                    .map((x) =>
                        Array.from(
                            Array(Math.min(y1, 100) - y0).keys(),
                            (y) => `${x},${y + y0}`,
                        ),
                    ),
            }));

            await table.draw();
            return {
                global: customElements.get("regular-table") !== undefined,
                scoped: table instanceof lib.RegularTableElement,
                first: table.querySelector("tbody td")?.textContent,
            };
        });

        expect(result).toEqual({ global: false, scoped: true, first: "0,0" });
    });
});
