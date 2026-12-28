import type { Resource } from "@/game/cityTypes";
import { GameText } from "@/game/GameText";
import { NameAndDot } from "@/game/NameAndDot";
import type { Named } from "@/game/named";
import { pictureOfResource } from "./resourceList";
import styles from "./ResourceName.module.css";

export function ResourceName({ resource, onOpen }: { resource: Resource; onOpen: (thing: Named) => void }) {
  const picture = pictureOfResource(resource);
  return (
    <div className={styles.name}>
      {picture && <GameText text={[{ icon: picture }]} />}
      <NameAndDot thing={{ ref: resource.ref, onlyFor: [] }} dot={false} onOpen={onOpen} />
    </div>
  );
}
