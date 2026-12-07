"use client";

import type { Spec } from "@json-render/core";
import { JSONUIProvider, Renderer } from "@json-render/react";
import { useMemo } from "react";
import { registry } from "@/genui/registry";

export type GenUIHandlers = {
  ask: (prompt: string) => void;
  openCompany: (companyId: string) => void;
};

/**
 * 1メッセージ分の生成UIを描画する。
 * state はストリームの最初のパッチで届くため、root が届いた時点でプロバイダをマウントすれば
 * initialState として渡せる（以降はユーザー操作で更新される）。
 */
export function GenUIView({
  spec,
  loading,
  handlers,
}: {
  spec: Spec;
  loading: boolean;
  handlers: GenUIHandlers;
}) {
  const actionHandlers = useMemo(
    () => ({
      ask: (params: Record<string, unknown>) => handlers.ask(String(params.prompt ?? "")),
      openCompany: (params: Record<string, unknown>) =>
        handlers.openCompany(String(params.companyId ?? "")),
    }),
    [handlers],
  );

  if (!spec.root || !spec.elements?.[spec.root]) return null;

  return (
    <div className="@container min-w-0">
      <JSONUIProvider
        registry={registry}
        initialState={(spec.state as Record<string, unknown> | undefined) ?? {}}
        handlers={actionHandlers}
      >
        <Renderer spec={spec} registry={registry} loading={loading} />
      </JSONUIProvider>
    </div>
  );
}
