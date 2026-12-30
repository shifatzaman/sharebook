/** An expected problem is returned as a value, so the screen can show it next to the input. */
export type Result<Value, Problem> = { ok: true; value: Value } | { ok: false; problem: Problem };
