/**
 * Searchable dropdown country chooser.
 *
 * @author Stefan Larisch <Sonlong>, Marco Daries <xDeraiser>
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 */

import { getPhrase } from "WoltLabSuite/Core/Language";
import { hide as hideElement, identify } from "WoltLabSuite/Core/Dom/Util";
import UiDropdownSimple from "WoltLabSuite/Core/Ui/Dropdown/Simple";
import { triggerEvent } from "WoltLabSuite/Core/Core";

const _choosers = new Map<ChooserId, ChooserData>();
const _forms = new WeakMap<HTMLFormElement, ChooserId[]>();
const _submitInputs = new Map<ChooserId, HTMLInputElement>();

/**
 * Normalizes a string for case and accent insensitive searching.
 */
function normalize(value: string): string {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase();
}

function createFlag(iconPath: string, lazy: boolean): HTMLImageElement {
  const img = document.createElement("img");
  img.src = iconPath;
  img.alt = "";
  img.className = "countryFlagChooser__flag";
  img.height = 16;
  img.width = 24;
  img.loading = lazy ? "lazy" : "eager";

  return img;
}

function createFlagPlaceholder(): HTMLSpanElement {
  const placeholder = document.createElement("span");
  placeholder.className = "countryFlagChooser__flag countryFlagChooser__flag--empty";

  return placeholder;
}

function createItem(code: string, name: string, iconPath: string | null): ItemData {
  const listItem = document.createElement("li");
  listItem.className = "countryFlagChooser__option";
  listItem.dataset.countryCode = code;
  listItem.setAttribute("role", "option");
  listItem.setAttribute("aria-selected", "false");
  identify(listItem);

  const content = document.createElement("span");
  content.className = "countryFlagChooser__item";
  content.append(iconPath !== null ? createFlag(iconPath, true) : createFlagPlaceholder());

  const label = document.createElement("span");
  label.className = "countryFlagChooser__label";
  label.textContent = name;
  content.append(label);

  listItem.append(content);

  return {
    code,
    iconPath,
    listItem,
    name,
    searchValue: normalize(name),
  };
}

function initElement(
  chooserId: ChooserId,
  element: SelectFieldOrHiddenInput,
  countryCode: string,
  countries: Countries,
  callback: CallbackSelect | undefined,
  allowEmptyValue: boolean,
  immutable: boolean,
): void {
  const container = document.createElement("div");
  container.className = "countryFlagChooser";

  const parent = element.parentElement!;
  if (parent.nodeName === "DD") {
    parent.insertAdjacentElement("afterbegin", container);
  } else {
    element.insertAdjacentElement("beforebegin", container);
  }

  hideElement(element);

  const dropdownToggle = document.createElement("button");
  dropdownToggle.type = "button";
  dropdownToggle.className = "countryFlagChooser__toggle";
  dropdownToggle.disabled = immutable;
  dropdownToggle.setAttribute("aria-haspopup", "listbox");
  dropdownToggle.setAttribute("aria-expanded", "false");
  container.append(dropdownToggle);

  // The form label points to the hidden input, link it to the toggle instead.
  const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(chooserId)}"]`);
  if (label !== null) {
    dropdownToggle.setAttribute("aria-labelledby", `${identify(label)} ${identify(dropdownToggle)}`);

    label.addEventListener("click", (event) => {
      event.preventDefault();
      dropdownToggle.focus();
    });
  }

  const clearButton = document.createElement("button");
  clearButton.type = "button";
  clearButton.className = "countryFlagChooser__clear";
  clearButton.title = getPhrase("wcf.global.country.noSelection");
  clearButton.setAttribute("aria-label", clearButton.title);
  clearButton.hidden = true;
  const clearIcon = document.createElement("fa-icon");
  clearIcon.setIcon("xmark");
  clearButton.append(clearIcon);
  container.append(clearButton);

  const menu = document.createElement("div");
  menu.className = "dropdownMenu countryFlagChooser__menu";

  const search = document.createElement("div");
  search.className = "countryFlagChooser__search";
  menu.append(search);

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.autocomplete = "off";
  searchInput.placeholder = getPhrase("wcf.global.filter.placeholder");
  searchInput.setAttribute("aria-label", searchInput.placeholder);
  searchInput.setAttribute("role", "combobox");
  searchInput.setAttribute("aria-autocomplete", "list");
  searchInput.setAttribute("aria-expanded", "true");
  search.append(searchInput);

  const dropdownMenu = document.createElement("ul");
  dropdownMenu.className = "countryFlagChooser__list";
  dropdownMenu.setAttribute("role", "listbox");
  searchInput.setAttribute("aria-controls", identify(dropdownMenu));
  menu.append(dropdownMenu);

  const noMatches = document.createElement("div");
  noMatches.className = "countryFlagChooser__noMatches";
  noMatches.textContent = getPhrase("wcf.global.filter.error.noMatches");
  noMatches.hidden = true;
  menu.append(noMatches);

  const items: ItemData[] = [];
  if (allowEmptyValue) {
    items.push(createItem("", getPhrase("wcf.global.country.noSelection"), null));
  }
  Object.entries(countries).forEach(([code, country]) => {
    items.push(createItem(code, country.countryName, country.iconPath));
  });

  const fragment = document.createDocumentFragment();
  items.forEach((item) => fragment.append(item.listItem));
  dropdownMenu.append(fragment);

  const chooser: ChooserData = {
    allowEmptyValue,
    callback,
    clearButton,
    container,
    containerId: identify(container),
    dropdownMenu,
    dropdownToggle,
    element,
    highlighted: null,
    items,
    menu,
    noMatches,
    searchInput,
  };
  _choosers.set(chooserId, chooser);

  updateSelection(chooser, countryCode);

  if (!immutable) {
    initDropdown(chooserId, chooser);
  }

  // bind to submit event
  const form = element.closest("form");
  if (form !== null) {
    form.addEventListener("submit", onSubmit);

    let chooserIds = _forms.get(form);
    if (chooserIds === undefined) {
      chooserIds = [];
      _forms.set(form, chooserIds);
    }

    if (!chooserIds.includes(chooserId)) {
      chooserIds.push(chooserId);
    }
  }
}

function initDropdown(chooserId: ChooserId, chooser: ChooserData): void {
  const { containerId, dropdownMenu, dropdownToggle, menu, searchInput } = chooser;

  UiDropdownSimple.initFragment(chooser.container, menu);
  UiDropdownSimple.registerCallback(containerId, (_containerId, action) => {
    if (action === "open") {
      onOpen(chooser);
    } else {
      dropdownToggle.setAttribute("aria-expanded", "false");
    }
  });

  const close = (focusToggle: boolean): void => {
    UiDropdownSimple.close(containerId);
    if (focusToggle) {
      dropdownToggle.focus();
    }
  };

  dropdownToggle.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    UiDropdownSimple.toggleDropdown(containerId, dropdownToggle, true);
  });

  dropdownToggle.addEventListener("keydown", (event) => {
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !UiDropdownSimple.isOpen(containerId)) {
      event.preventDefault();

      UiDropdownSimple.open(containerId, true, dropdownToggle);
    }
  });

  chooser.clearButton.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();

    select(chooserId, "");
    dropdownToggle.focus();
  });

  // Clicks inside the menu must not reach the global click handler that closes all dropdowns.
  menu.addEventListener("click", (event) => {
    event.stopPropagation();

    const listItem = (event.target as HTMLElement).closest<HTMLLIElement>(".countryFlagChooser__option");
    if (listItem !== null) {
      select(chooserId, listItem.dataset.countryCode!, listItem);
      close(true);
    }
  });

  dropdownMenu.addEventListener("mousemove", (event) => {
    const listItem = (event.target as HTMLElement).closest<HTMLLIElement>(".countryFlagChooser__option");
    if (listItem !== null && listItem !== chooser.highlighted) {
      setHighlighted(chooser, listItem, false);
    }
  });

  searchInput.addEventListener("input", () => {
    filter(chooser, searchInput.value);
  });

  searchInput.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        event.preventDefault();

        const visibleItems = getVisibleItems(chooser);
        if (visibleItems.length === 0) {
          return;
        }

        const index = chooser.highlighted === null ? -1 : visibleItems.indexOf(chooser.highlighted);
        let newIndex: number;
        if (event.key === "ArrowDown") {
          newIndex = index + 1 >= visibleItems.length ? 0 : index + 1;
        } else {
          newIndex = index - 1 < 0 ? visibleItems.length - 1 : index - 1;
        }

        setHighlighted(chooser, visibleItems[newIndex], true);
        break;
      }

      case "Enter":
        event.preventDefault();

        if (chooser.highlighted !== null) {
          select(chooserId, chooser.highlighted.dataset.countryCode!, chooser.highlighted);
          close(true);
        }
        break;

      case "Escape":
        event.preventDefault();
        close(true);
        break;

      case "Tab":
        close(false);
        break;
    }
  });
}

function onOpen(chooser: ChooserData): void {
  chooser.dropdownToggle.setAttribute("aria-expanded", "true");
  chooser.menu.style.setProperty("width", `${chooser.container.offsetWidth}px`);

  chooser.searchInput.value = "";
  filter(chooser, "");

  const selected = chooser.items.find((item) => item.listItem.getAttribute("aria-selected") === "true");
  setHighlighted(chooser, selected?.listItem ?? getVisibleItems(chooser)[0] ?? null, true);

  chooser.searchInput.focus({ preventScroll: true });
}

/**
 * Shows only the items matching the query, matches at the start of the name come first.
 */
function filter(chooser: ChooserData, query: string): void {
  const value = normalize(query.trim());

  if (value === "") {
    chooser.items.forEach((item) => {
      item.listItem.hidden = false;
      chooser.dropdownMenu.append(item.listItem);
    });
  } else {
    const startsWith: HTMLLIElement[] = [];
    const contains: HTMLLIElement[] = [];

    chooser.items.forEach((item) => {
      let matches = false;
      if (item.code !== "") {
        if (item.searchValue.startsWith(value) || item.code === value) {
          startsWith.push(item.listItem);
          matches = true;
        } else if (item.searchValue.includes(value)) {
          contains.push(item.listItem);
          matches = true;
        }
      }

      item.listItem.hidden = !matches;
    });

    chooser.dropdownMenu.append(...startsWith, ...contains);
  }

  const visibleItems = getVisibleItems(chooser);
  chooser.noMatches.hidden = visibleItems.length > 0;
  chooser.dropdownMenu.scrollTop = 0;
  setHighlighted(chooser, visibleItems[0] ?? null, false);
}

function getVisibleItems(chooser: ChooserData): HTMLLIElement[] {
  return Array.from(chooser.dropdownMenu.children).filter(
    (listItem): listItem is HTMLLIElement => listItem instanceof HTMLLIElement && !listItem.hidden,
  );
}

function setHighlighted(chooser: ChooserData, listItem: HTMLLIElement | null, scrollIntoView: boolean): void {
  chooser.highlighted?.classList.remove("active");
  chooser.highlighted = listItem;

  if (listItem === null) {
    chooser.searchInput.removeAttribute("aria-activedescendant");
    return;
  }

  listItem.classList.add("active");
  chooser.searchInput.setAttribute("aria-activedescendant", listItem.id);

  if (scrollIntoView) {
    const list = chooser.dropdownMenu;
    if (listItem.offsetTop < list.scrollTop) {
      list.scrollTop = listItem.offsetTop;
    } else if (listItem.offsetTop + listItem.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = listItem.offsetTop + listItem.offsetHeight - list.clientHeight;
    }
  }
}

/**
 * Updates the toggle, the selected list item and the clear button for the given country code.
 */
function updateSelection(chooser: ChooserData, countryCode: string): void {
  const { dropdownToggle } = chooser;
  const item = chooser.items.find((item) => item.code === countryCode && item.code !== "");

  chooser.items.forEach((entry) => {
    entry.listItem.setAttribute("aria-selected", entry.code === countryCode ? "true" : "false");
  });

  dropdownToggle.replaceChildren();

  const label = document.createElement("span");
  label.className = "countryFlagChooser__label";
  if (item !== undefined && item.iconPath !== null) {
    dropdownToggle.append(createFlag(item.iconPath, false));
    label.textContent = item.name;
  } else {
    dropdownToggle.append(createFlagPlaceholder());
    label.classList.add("countryFlagChooser__label--empty");
    label.textContent = getPhrase("wcf.global.country.noSelection");
  }
  dropdownToggle.append(label);

  const caret = document.createElement("fa-icon");
  caret.className = "countryFlagChooser__caret";
  caret.setIcon("chevron-down");
  dropdownToggle.append(caret);

  const showClearButton = chooser.allowEmptyValue && item !== undefined && !dropdownToggle.disabled;
  chooser.clearButton.hidden = !showClearButton;
  chooser.container.classList.toggle("countryFlagChooser--clearable", showClearButton);
}

/**
 * Ensures that the value of each country chooser in the form is submitted.
 *
 * If the chooser element itself is not part of the form under the chooser id,
 * a single hidden input field is created and updated on every submit.
 */
function onSubmit(event: Event): void {
  const form = event.currentTarget as HTMLFormElement;
  const chooserIds = _forms.get(form);
  if (chooserIds === undefined) {
    return;
  }

  chooserIds.forEach((chooserId) => {
    const chooser = _choosers.get(chooserId);
    if (chooser === undefined) {
      return;
    }

    if (chooser.element.form === form && chooser.element.name === chooserId) {
      return;
    }

    let input = _submitInputs.get(chooserId);
    if (input === undefined || input.form !== form) {
      input = document.createElement("input");
      input.type = "hidden";
      input.name = chooserId;
      form.appendChild(input);

      _submitInputs.set(chooserId, input);
    }

    input.value = chooser.element.value;
  });
}

function select(chooserId: ChooserId, countryCode: string, listItem?: HTMLElement): void {
  const chooser = _choosers.get(chooserId)!;

  if (listItem === undefined) {
    listItem = chooser.items.find((item) => item.code === countryCode)?.listItem;

    if (listItem === undefined) {
      throw new Error(`Country list item for code '${countryCode}' not found.`);
    }
  }

  chooser.element.value = countryCode;
  triggerEvent(chooser.element, "change");

  updateSelection(chooser, countryCode);

  // execute callback
  if (typeof chooser.callback === "function") {
    chooser.callback(listItem);
  }
}

/** EXPORT */

/**
 * Returns the chooser for an input field.
 */
export function getChooser(chooserId: ChooserId): ChooserData {
  const chooser = _choosers.get(chooserId);
  if (chooser === undefined) {
    throw new Error(`Country chooser with id '${chooserId}' not found.`);
  }

  return chooser;
}

/**
 * Get the country code for a chooser.
 */
export function getCountryCode(chooserId: ChooserId): string {
  return getChooser(chooserId).element.value;
}

/**
 * Remove a chooser by its id.
 */
export function removeChooser(chooserId: ChooserId): void {
  const chooser = _choosers.get(chooserId);
  if (chooser !== undefined) {
    UiDropdownSimple.destroy(chooser.containerId);
  }

  _choosers.delete(chooserId);
  _submitInputs.delete(chooserId);
}

export function setCountryCode(chooserId: ChooserId, countryCode: string): void {
  if (_choosers.get(chooserId) === undefined) {
    throw new Error(`Country chooser with id '${chooserId}' not found.`);
  }

  select(chooserId, countryCode);
}

/**
 * Setup a new chooser.
 *
 * The parameter `immutable` is available since 2.0.1.
 */
export function setup(
  containerId: string,
  chooserId: ChooserId,
  countryCode: string,
  countries: Countries,
  callback: CallbackSelect | undefined,
  allowEmptyValue: boolean,
  immutable = false,
): void {
  if (_choosers.has(chooserId)) {
    return;
  }

  const container = document.getElementById(containerId);
  if (container === null) {
    throw new Error(`Expected a valid container id, cannot find '${chooserId}'`);
  }

  let element = document.getElementById(chooserId) as SelectFieldOrHiddenInput | null;
  if (element === null) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.id = chooserId;
    input.name = chooserId;
    input.value = countryCode;
    container.appendChild(input);

    element = input;
  }

  initElement(chooserId, element, countryCode, countries, callback, allowEmptyValue, immutable);
}

type CallbackSelect = (listItem: HTMLElement) => void;
type ChooserId = string;
type SelectFieldOrHiddenInput = HTMLSelectElement | HTMLInputElement;

interface ChooserData {
  allowEmptyValue: boolean;
  callback: CallbackSelect | undefined;
  clearButton: HTMLButtonElement;
  container: HTMLDivElement;
  containerId: string;
  dropdownMenu: HTMLUListElement;
  dropdownToggle: HTMLButtonElement;
  element: SelectFieldOrHiddenInput;
  highlighted: HTMLLIElement | null;
  items: ItemData[];
  menu: HTMLDivElement;
  noMatches: HTMLDivElement;
  searchInput: HTMLInputElement;
}

interface ItemData {
  code: string;
  iconPath: string | null;
  listItem: HTMLLIElement;
  name: string;
  searchValue: string;
}

interface Countries {
  [key: string]: CountryData;
}

interface CountryData {
  countryName: string;
  iconPath: string;
}
