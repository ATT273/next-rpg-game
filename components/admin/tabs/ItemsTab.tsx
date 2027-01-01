import { useState } from "react";
import useGameStore from "@/store/store";
import items from "@/data/items";
import { MAX_ITEM_LEVEL, RARITY_DATA } from "@/constants/items.constants";
import { addItem, MAX_INVENTORY, removeItem, setItemStat } from "@/lib/admin/actions";
import { cn } from "@/lib/utils";
import { Btn, FIELD_CLASS, NumberField, Section } from "../ui";

const ITEM_STATS = ["atk", "def", "spd", "int", "maxHP", "maxMP"] as const;

const ItemsTab = () => {
  const inventory = useGameStore((state) => state.player.items);
  const [level, setLevel] = useState(1);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const isFull = inventory.length >= MAX_INVENTORY;
  const matches = items.filter((item) => item.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <Section title={`Inventory ${inventory.length}/${MAX_INVENTORY}`}>
        {inventory.length === 0 && <p>Empty</p>}
        {inventory.map((item) => (
          <div key={item.instanceId} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className={cn("font-semibold", RARITY_DATA[item.rarity]?.textColor)}>
                {item.name} +{item.itemLevel}
              </span>
              <div className="flex gap-1">
                <Btn
                  active={editing === item.instanceId}
                  onClick={() => setEditing(editing === item.instanceId ? null : item.instanceId)}
                >
                  Edit
                </Btn>
                <Btn onClick={() => removeItem(item.instanceId)}>Remove</Btn>
              </div>
            </div>
            {editing === item.instanceId && (
              <div className="grid grid-cols-2 gap-2">
                {ITEM_STATS.map((stat) => (
                  <NumberField
                    key={stat}
                    label={stat}
                    value={item.stats[stat] ?? 0}
                    onChange={(v) => setItemStat(item.instanceId, stat, v)}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </Section>

      <Section title="Add item (x2 = a pair to forge)">
        <div className="flex gap-2">
          <input
            className={`${FIELD_CLASS} min-w-0 flex-1`}
            placeholder="Search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <NumberField label="lvl" value={level} onChange={(v) => setLevel(Math.min(MAX_ITEM_LEVEL, Math.max(1, v)))} />
        </div>
        {matches.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-2">
            <span className={RARITY_DATA[item.rarity]?.textColor}>{item.name}</span>
            <div className="flex gap-1">
              <Btn disabled={isFull} onClick={() => addItem(item.key, level)}>
                Add
              </Btn>
              <Btn
                disabled={inventory.length > MAX_INVENTORY - 2}
                onClick={() => {
                  addItem(item.key, level);
                  addItem(item.key, level);
                }}
              >
                x2
              </Btn>
            </div>
          </div>
        ))}
      </Section>
    </>
  );
};

export default ItemsTab;
