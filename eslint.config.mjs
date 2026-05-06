import next from "eslint-config-next";

/** @type {import("eslint").Linter.FlatConfig[]} */
const config = [...next, { ignores: ["functions/**"] }];

export default config;
