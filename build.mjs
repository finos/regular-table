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

import esbuild from "esbuild";
import { BuildCss } from "@prospective.co/procss/target/cjs/procss.js";
import * as fs from "node:fs";
import * as path_mod from "node:path";
import { execSync } from "node:child_process";

const BUILD = [
    {
        entryPoints: [
            { in: "src/ts/index.ts", out: "regular-table" },
            { in: "src/ts/components.ts", out: "components" },
        ],
        format: "esm",
        splitting: true,
        loader: {
            ".css": "text",
            ".html": "text",
        },
        outdir: "dist/esm",
        target: ["ESNext"],
        bundle: true,
        minify: !process.env.PSP_DEBUG,
        minifySyntax: true,
        minifyIdentifiers: true,
        minifyWhitespace: true,
        mangleProps: /^[_#]/,
        sourcemap: true,
        metafile: true,
        entryNames: "[name]",
        chunkNames: "[name]-[hash]",
        assetNames: "[name]",
    },
];

function add(builder, path) {
    builder.add(
        path,
        fs.readFileSync(path_mod.join("./src/less", path)).toString(),
    );
}

async function compile_css() {
    fs.mkdirSync("dist/css", { recursive: true });
    const builder1 = new BuildCss("");
    add(builder1, "./container.less");
    fs.writeFileSync(
        "dist/css/container.css",
        builder1.compile().get("container.css"),
    );

    const builder3 = new BuildCss("");
    add(builder3, "./sub-cell-scrolling.less");
    add(builder3, "./material.less");
    fs.writeFileSync(
        "dist/css/material.css",
        builder3.compile().get("material.css"),
    );
    fs.writeFileSync(
        "dist/css/sub-cell-scrolling.css",
        builder3.compile().get("sub-cell-scrolling.css"),
    );
}

async function compile_types() {
    console.log("\nCompiling TypeScript declarations...");
    try {
        execSync("tsc -p tsconfig.json", { stdio: "inherit" });
        console.log("TypeScript declarations compiled successfully");
    } catch (error) {
        console.error("Failed to compile TypeScript declarations");
        throw error;
    }
}

async function build_all() {
    await compile_css();
    await compile_types();
    await Promise.all(
        BUILD.map(async (x) => {
            console.log("");
            const result = await esbuild.build(x);
            for (const { inputs, bytes } of Object.values(
                result.metafile.outputs,
            )) {
                for (const input of Object.keys(inputs)) {
                    if (inputs[input].bytesInOutput / bytes < 0.05) {
                        delete inputs[input];
                    }
                }
            }

            const text = await esbuild.analyzeMetafile(result.metafile, {
                color: true,
            });

            console.log(text);
        }),
    );
}

build_all();
