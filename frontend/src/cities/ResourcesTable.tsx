import type { ReactNode } from "react";
import type { Player } from "@/game/buildings/forPlayer";
import { linesOf } from "@/game/buildings/linesOf";
import type { CitiesAnswer, Resource } from "@/game/cityTypes";
import { Costs } from "@/game/Costs";
import { useExtra } from "@/game/load";
import type { Named } from "@/game/named";
import type { UnitsAnswer } from "@/game/unitTypes";
import { DataTable, type Column } from "@/parts/DataTable";
import { phone, useMedia } from "@/parts/useMedia";
import { GroupHeading } from "@/parts/GroupHeading";
import { boosterOf, paidInWords } from "./resourceList";
import { ResourceName } from "./ResourceName";
import { RowLines } from "./RowLines";
import { priceInDust } from "./words";
import styles from "./CityTable.module.css";

interface ResourcesTableProps {
  /** Undefined while it is on the way. */
  answer?: CitiesAnswer;
  found: Resource[];
  player: Player;
  openKey?: string;
  /** The details of the open row. */
  opened: ReactNode;
  onOpen: (resource: Named) => void;
  empty: ReactNode;
}

export function ResourcesTable({ answer, found, player, openKey, opened, onOpen, empty }: ResourcesTableProps) {
  const onPhone = useMedia(phone);
  // Only they say whose a unit is.
  const units = useExtra<UnitsAnswer>(player.faction && "/units")?.units;
  const buildings = answer ? [...answer.improvements, ...answer.districts.map(({ building }) => building)] : [];

  const columns: Column<Resource>[] = [
    { id: "name", title: "Resource", cell: (resource) => <ResourceName resource={resource} onOpen={onOpen} /> },
    {
      id: "use",
      title: "What it is for",
      wraps: 220,
      place: "text",
      cell: (resource) => {
        const { ref, booster } = resource;
        const nothing = player.faction ? `Nothing for the ${player.faction.name}` : "Nothing";
        return booster.length > 0 ? (
          <RowLines name={ref.name} lines={linesOf(boosterOf(resource), player)} nothing={nothing} onOpen={() => onOpen(ref)} />
        ) : (
          paidInWords(resource, player, buildings, units) || nothing
        );
      },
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
    { id: "strategic", title: "Strategic", note: "for units, improvements and Districts" },
    { id: "luxury", title: "Luxury" },
  ]
    .map(({ id, ...heading }) => {
      const rows = found.filter((resource) => resource.group === id);
      return { id, heading: <GroupHeading {...heading} amount={rows.length} />, rows };
    })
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
      opened={opened}
      empty={empty}
    />
  );
}
