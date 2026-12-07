/**
 * json-render の spec（フラットな要素マップ）を組み立てるための小さなビルダー。
 * モックエージェントはこれで「LLM が生成したはずの spec」を作る。
 */
import type { Spec, UIElement, VisibilityCondition } from "@json-render/core";

type Props = Record<string, unknown>;

export interface Node {
  key: string;
}

export class SpecBuilder {
  private elements: Record<string, UIElement> = {};
  private seq = 0;
  state: Record<string, unknown> = {};

  /** 要素を追加してキーを返す。children には子要素のキーを渡す */
  el(
    type: string,
    props: Props = {},
    children: Node[] = [],
    options: { visible?: VisibilityCondition } = {},
  ): Node {
    const key = `${type.toLowerCase()}-${++this.seq}`;
    this.elements[key] = {
      type,
      props,
      children: children.map((c) => c.key),
      ...(options.visible !== undefined ? { visible: options.visible } : {}),
    };
    return { key };
  }

  build(root: Node): Spec {
    return {
      root: root.key,
      elements: this.elements,
      ...(Object.keys(this.state).length ? { state: this.state } : {}),
    };
  }
}

export type JsonPatch = { op: "add" | "replace"; path: string; value: unknown };

const escape = (s: string) => s.replace(/~/g, "~0").replace(/\//g, "~1");

/**
 * 完成した spec を「LLM が少しずつ出力する」順番の JSON Patch 列に分解する。
 * state → root → 親要素（children 空）→ 子要素 → 親への children 追加…の深さ優先順。
 * こうすることでクライアントは上から順に UI が組み上がっていく様子を描画できる。
 */
export function specToPatches(spec: Spec): JsonPatch[] {
  const patches: JsonPatch[] = [];
  if (spec.state) patches.push({ op: "add", path: "/state", value: spec.state });
  patches.push({ op: "add", path: "/root", value: spec.root });
  patches.push({ op: "add", path: "/elements", value: {} });

  const visit = (key: string, parent?: string) => {
    const el = spec.elements[key];
    if (!el) return;
    patches.push({
      op: "add",
      path: `/elements/${escape(key)}`,
      value: { ...el, children: [] },
    });
    if (parent) {
      patches.push({ op: "add", path: `/elements/${escape(parent)}/children/-`, value: key });
    }
    for (const child of el.children ?? []) visit(child, key);
  };
  visit(spec.root);
  return patches;
}
