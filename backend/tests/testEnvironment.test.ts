import assert from "node:assert/strict";
import { test } from "node:test";

import {
  configureTestEnvironment,
} from "./testEnvironment";

test("Valida o ambiente isolado", () => {
  const environment =
    configureTestEnvironment();

  assert.equal(
    process.env.NODE_ENV,
    "test"
  );

  assert.equal(
    process.env.ASSISTANT_ENABLED,
    "true"
  );

  assert.equal(
    process.env.GEMINI_API_KEY,
    ""
  );

  assert.ok(
    environment.databaseHost.endsWith(
      ".neon.tech"
    )
  );

  assert.ok(
    environment.databaseName.length > 0
  );
});

test("Bloqueia execução em produção", () => {
  const previousEnv =
    process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = "production";

    assert.throws(
      () => configureTestEnvironment(),
      /NODE_ENV=test/
    );
  } finally {
    if (previousEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousEnv;
    }
  }
});