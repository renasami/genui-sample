/**
 * RFC 6902 JSON Patch（add / replace / remove）を構造共有で適用する。
 *
 * spec 全体を複製すると、変更のない要素の props まで参照が変わり、
 * チャートのアニメーションがパッチのたびに再実行されてしまう。
 * 変更されたパス上のオブジェクトだけを複製し、それ以外は参照を保つ。
 */
type Json = unknown;
type Patch = { op: string; path: string; value?: Json };

const decode = (seg: string) => seg.replace(/~1/g, "/").replace(/~0/g, "~");

function setIn(node: Json, segs: string[], op: string, value: Json): Json {
  const [head, ...rest] = segs;
  if (Array.isArray(node)) {
    const arr = node.slice();
    const idx = head === "-" ? arr.length : Number(head);
    if (rest.length === 0) {
      if (op === "remove") arr.splice(idx, 1);
      else if (op === "add") arr.splice(idx, 0, value);
      else arr[idx] = value;
      return arr;
    }
    arr[idx] = setIn(arr[idx], rest, op, value);
    return arr;
  }
  const obj = { ...((node as Record<string, Json>) ?? {}) };
  if (rest.length === 0) {
    if (op === "remove") delete obj[head];
    else obj[head] = value;
    return obj;
  }
  obj[head] = setIn(obj[head] ?? (rest[0] === "-" || /^\d+$/.test(rest[0]) ? [] : {}), rest, op, value);
  return obj;
}

export function applyPatchImmutable<T>(doc: T, patch: Patch): T {
  if (!["add", "replace", "remove"].includes(patch.op)) {
    throw new Error(`unsupported patch op: ${patch.op}`);
  }
  if (patch.path === "" || patch.path === "/") return patch.value as T;
  const segs = patch.path.slice(1).split("/").map(decode);
  return setIn(doc, segs, patch.op, patch.value) as T;
}
