"use client";

import { createContext, useContext } from "react";

/**
 * 生成UIのアニメーション（チャートの描画・要素のフェードイン）を有効にするか。
 * ストリーミング中の回答では演出として再生し、ノートに貼り付けた回答のような
 * 「読み返す」用途では静的に表示する。
 */
export const GenUIMotionContext = createContext(true);

export const useGenUIMotion = () => useContext(GenUIMotionContext);

/** 静的表示用のラッパー。チャートのアニメーションと .genui-in のフェードインを止める */
export function StaticGenUI({ children }: { children: React.ReactNode }) {
  return (
    <GenUIMotionContext.Provider value={false}>
      <div className="genui-static">{children}</div>
    </GenUIMotionContext.Provider>
  );
}
