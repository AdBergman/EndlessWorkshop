import type { ReactNode } from "react";
import type { CitiesAnswer, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import type { Named } from "@/game/named";
import { DataTable, type Column } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import type { Player } from "./cityList";
import { GroupHeading } from "./GroupHeading";
import { linesOf } from "./linesOfRow";
import { boosterOf, paidInWords } from "./resourceList";
import { ResourceName } from "./ResourceName";
import { RowLines } from "./RowLines";
import { WithUnits } from "./WithUnits";
import { priceInDust } from "./words";
import styles from "./CityTable.module.css";

interface ResourcesTableProps {
  /** Undefined while it is on the way. */
  answer?: CitiesAnswer;
  found: Resource[];
  player: Player;
  openKey?: string;
  onOpen: (resource: Named) => void;
  empty: ReactNode;
}

export function ResourcesTable({ answer, found, player, openKey, onOpen, empty }: ResourcesTableProps) {
  const onPhone = useMedia(phone);
  const buildings = answer ? [...answer.improvements, ...answer.districts.map(({ building }) => building)] : [];

  const columns: Column<Resource>[] = [
    { id: "name", title: "Resource", cell: (resource) => <ResourceName resource={resource} onOpen={onOpen} /> },
    {
      id: "use",
      title: "What it is for",
      wraps: 220,
      place: "text",
      cell: (resource) => <WhatItIsFor resource={resource} player={player} buildings={buildings} onOpen={onOpen} />,
    },
    {
      id: "extractor",
      title: "Its Extractor costs",
      wraps: 150,
      place: "text",
      cell: ({ extractor }) =>
        extractor && (
          <>
            <span className={styles.onPhone}>Its Extractor </span>
            <Costs costs={extractor.costs} />
          </>
        ),
    },
    {
      id: "market",
      title: "Marketplace",
      place: "top",
      cell: ({ marketPrice }) =>
        marketPrice ? `Starts at ${priceInDust(marketPrice.first)}` : <span className="muted">Not known</span>,
    },
  ];
  const groups = [
    { id: "strategic", title: "Strategic", note: "pays for units, improvements and Districts" },
    { id: "luxury", title: "Luxury", note: answer?.resourceRules.booster },
  ]
    .map(({ id, ...heading }) => ({
      id,
      heading: <GroupHeading {...heading} />,
      rows: found.filter((resource) => resource.group === id),
    }))
    .filter((group) => group.rows.length > 0);

  return (
    <DataTable
      label="Resources"
      hideTitles={onPhone || undefined}
      columns={columns}
      rows={groups.flatMap((group) => group.rows)}
      groups={groups}
      rowKey={(resource) => resource.ref.key}
      openKey={openKey}
      empty={empty}
    />
  );
}

interface WhatItIsForProps extends Pick<ResourcesTableProps, "player" | "onOpen"> {
  resource: Resource;
  buildings: Parameters<typeof paidInWords>[2];
}

/** "+20 Dust on City", "23 units · 2 Extractors". */
function WhatItIsFor({ resource, player, buildings, onOpen }: WhatItIsForProps) {
  const { ref, booster, usedBy } = resource;
  const nothing = player.faction ? `Nothing for the ${player.faction.name}` : "Nothing";
  if (booster.length > 0) {
    return <RowLines name={ref.name} lines={linesOf(boosterOf(resource), player)} nothing={nothing} onOpen={() => onOpen(ref)} />;
  }
  if (!player.faction || !usedBy.some(({ kind }) => kind === "unit")) return paidInWords(resource, player, buildings) || nothing;
  return <WithUnits>{(units) => paidInWords(resource, player, buildings, units) || nothing}</WithUnits>;
}
