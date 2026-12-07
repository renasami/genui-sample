"use client";

/**
 * カタログ（catalog.ts）の各コンポーネントに React 実装を割り当てる。
 * 型は catalog の Zod スキーマから推論されるため、props の不整合はコンパイル時に検出される。
 */
import { defineRegistry } from "@json-render/react";
import { catalog } from "./catalog";
import { BarChart, ComboChart, DonutChart, LineChart, RadarChart } from "./components/charts";
import {
  CompanyHeader,
  DataTable,
  FollowUps,
  ScreeningTable,
  SegmentedControl,
  Slider,
} from "./components/data";
import {
  Badge,
  Callout,
  Card,
  Grid,
  Heading,
  KpiCard,
  ProgressMeter,
  RankingBars,
  SourceNote,
  Stack,
  Text,
  Timeline,
} from "./components/primitives";

export const { registry } = defineRegistry(catalog, {
  components: {
    Stack: ({ props, children }) => <Stack {...props}>{children}</Stack>,
    Grid: ({ props, children }) => <Grid {...props}>{children}</Grid>,
    Card: ({ props, children }) => <Card {...props}>{children}</Card>,
    Heading: ({ props }) => <Heading {...props} />,
    Text: ({ props }) => <Text {...props} />,
    Badge: ({ props }) => <Badge {...props} />,
    Callout: ({ props }) => <Callout {...props} />,
    SourceNote: ({ props }) => <SourceNote {...props} />,
    CompanyHeader: ({ props }) => <CompanyHeader {...props} />,
    KpiCard: ({ props }) => <KpiCard {...props} />,
    ProgressMeter: ({ props }) => <ProgressMeter {...props} />,
    LineChart: ({ props }) => <LineChart {...props} />,
    BarChart: ({ props }) => <BarChart {...props} />,
    ComboChart: ({ props }) => <ComboChart {...props} />,
    DonutChart: ({ props }) => <DonutChart {...props} />,
    RadarChart: ({ props }) => <RadarChart {...props} />,
    DataTable: ({ props }) => <DataTable {...props} />,
    RankingBars: ({ props }) => <RankingBars {...props} />,
    Timeline: ({ props }) => <Timeline {...props} />,
    SegmentedControl: ({ props, bindings }) => <SegmentedControl {...props} bindings={bindings} />,
    Slider: ({ props, bindings }) => <Slider {...props} bindings={bindings} />,
    ScreeningTable: ({ props }) => <ScreeningTable {...props} />,
    FollowUps: ({ props }) => <FollowUps {...props} />,
  },
  actions: {
    // 実際のハンドラはホスト（チャット画面）側が ActionProvider/JSONUIProvider に渡す。
    // ここはカタログの型を満たすための既定実装。
    ask: async () => {},
    openCompany: async () => {},
  },
});
