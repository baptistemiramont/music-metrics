import { createContext, MouseEvent, ReactNode, useContext } from "react";
import clsx from "clsx";
import { uniq } from "../../services/tools";
import { Pointer } from "../../services/pointer";
import s from "./index.module.css";
import { texts } from "./texts";

function hasAdditiveSelectKeyPressed(ctrlKey: boolean, metaKey: boolean) {
  const isMac = /mac/i.test(navigator.platform);
  if (isMac) {
    return metaKey;
  }
  return ctrlKey;
}

function SelectionHelp() {
  return texts().help;
}

// How a list whose items are selectable tells how to select them, in the
// language the interface is shown in
export const SELECTION_HELP = <SelectionHelp />;

type EraseType = "yes" | "toggle" | "ifnotselected";

interface SelectableContext {
  selected: number[];
  select: (index: number, erase: EraseType) => void;
  selectTo: (index: number) => void;
}

export const SelectableContext = createContext<SelectableContext>({
  selected: [],
  select: () => {},
  selectTo: () => {},
});

interface SelectableContextProviderProps {
  children: ReactNode;
  selected: number[];
  setSelected: (selected: number[]) => void;
}

export const SelectableContextProvider = ({
  children,
  selected,
  setSelected,
}: SelectableContextProviderProps) => {
  const handleSelect = (index: number, erase: EraseType) => {
    if (erase === "yes") {
      setSelected([index]);
    } else if (erase === "toggle") {
      setSelected(
        selected.includes(index)
          ? selected.filter((other) => other !== index)
          : [...selected, index],
      );
    } else if (erase === "ifnotselected") {
      const isSelected = selected.indexOf(index) !== -1;
      if (!isSelected) {
        setSelected([index]);
      }
    }
  };

  const handleSelectTo = (index: number) => {
    const lastSelected = selected.at(-1);
    if (lastSelected === undefined) {
      setSelected([index]);
      return;
    }
    const order = Math.sign(index - lastSelected);
    console.log(order);
    const addedIndexes: number[] = [];
    for (
      let i = lastSelected;
      order < 0 ? i >= index : i <= index;
      i += order
    ) {
      addedIndexes.push(i);
    }
    setSelected(uniq([...selected, ...addedIndexes]));
  };

  return (
    <SelectableContext.Provider
      value={{ selected, select: handleSelect, selectTo: handleSelectTo }}>
      {children}
    </SelectableContext.Provider>
  );
};

interface SelectableProps {
  index: number;
  children: ReactNode;
}

export const Selectable = ({ children, index }: SelectableProps) => {
  const { selected, select, selectTo } = useContext(SelectableContext);

  // A plain click opens the page of the item, a key held selects it or takes
  // it out of the selection, or selects up to it
  const handleClick = (event: MouseEvent) => {
    const additive = hasAdditiveSelectKeyPressed(event.ctrlKey, event.metaKey);
    if (Pointer.type !== "mouse" || (!additive && !event.shiftKey)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    if (event.shiftKey) {
      selectTo(index);
    } else {
      select(index, "toggle");
    }
  };

  return (
    <div
      className={clsx(s.root, selected.indexOf(index) !== -1 && s.selected)}
      onClick={handleClick}>
      {children}
    </div>
  );
};
