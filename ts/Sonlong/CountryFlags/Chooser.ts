/**
 * Dropdown country chooser.
 *
 * @author Stefan Larisch <Sonlong>, Marco Daries <xDeraiser>
 * @copyright 2002-2025 Sonlong-Community
 * @license MIT License <https://opensource.org/licenses/MIT>
 */

import { getPhrase } from "WoltLabSuite/Core/Language";
import { hide as hideElement } from "WoltLabSuite/Core/Dom/Util";
import { init as initDropdownSimple } from "WoltLabSuite/Core/Ui/Dropdown/Simple";
import { triggerEvent } from "WoltLabSuite/Core/Core";

const _choosers = new Map<ChooserId, ChooserData>();
const _forms = new WeakMap<HTMLFormElement, ChooserId[]>();
const _submitInputs = new Map<ChooserId, HTMLInputElement>();

function initElement(
  chooserId: ChooserId,
  element: SelectFieldOrHiddenInput,
  countryCode: string,
  countries: Countries,
  callback: CallbackSelect | undefined,
  allowEmptyValue: boolean,
  immutable: boolean,
): void {
  let container: HTMLElement;

  const parent = element.parentElement!;
  if (parent.nodeName === "DD") {
    container = document.createElement("div");
    container.className = "dropdown";

    parent.insertAdjacentElement("afterbegin", container);
  } else {
    container = parent;
    container.classList.add("dropdown");
  }

  hideElement(element);

  const dropdownToggle = document.createElement("a");
  dropdownToggle.className = "dropdownToggle boxFlag box24 inputPrefix";
  if (parent.nodeName === "DD") {
    dropdownToggle.classList.add("button");
  }
  container.appendChild(dropdownToggle);

  const dropdownMenu = document.createElement("ul");
  dropdownMenu.className = "dropdownMenu countryFlag";
  dropdownMenu.style.maxHeight = "200px";
  dropdownMenu.style.overflowY = "auto";
  container.appendChild(dropdownMenu);

  function callbackClick(event: MouseEvent): void {
    const target = event.currentTarget as HTMLElement;
    const countryCode = target.dataset.countryCode!;

    const activeItem = dropdownMenu.querySelector(".active");
    if (activeItem !== null) {
      activeItem.classList.remove("active");
    }

    target.classList.add("active");

    select(chooserId, countryCode, target);
  }

  const icon = document.createElement("fa-icon");
  icon.setIcon("caret-down", true);

  const fragment = document.createDocumentFragment();

  Object.entries(countries).forEach(([code, country]) => {
    const listItem = document.createElement("li");
    listItem.className = "boxFlage";
    listItem.addEventListener("click", callbackClick);
    listItem.dataset.countryCode = code;
    fragment.appendChild(listItem);

    const link = document.createElement("a");
    link.className = "box24";
    link.href = "#";
    link.addEventListener("click", (event) => event.preventDefault());
    listItem.appendChild(link);

    const img = document.createElement("img");
    img.src = country.iconPath;
    img.alt = "";
    img.className = "iconFlag";
    img.height = 16;
    img.width = 24;
    img.loading = "eager";
    link.appendChild(img);

    const span = document.createElement("span");
    span.textContent = country.countryName;
    link.appendChild(span);

    if (code === countryCode) {
      dropdownToggle.innerHTML = link.innerHTML;
      dropdownToggle.append(icon);
    }
  });

  if (allowEmptyValue) {
    const divider = document.createElement("li");
    divider.className = "dropdownDivider";
    fragment.appendChild(divider);

    const listItem = document.createElement("li");
    listItem.dataset.countryCode = "";
    listItem.addEventListener("click", callbackClick);
    fragment.appendChild(listItem);

    const link = document.createElement("a");
    link.textContent = getPhrase("wcf.global.country.noSelection");
    listItem.appendChild(link);

    if (countryCode === "") {
      dropdownToggle.innerHTML = link.innerHTML;
      dropdownToggle.append(icon);
    }
  } else if (countryCode === "") {
    dropdownToggle.innerHTML = "";

    const div = document.createElement("div");
    dropdownToggle.appendChild(div);

    const icon = document.createElement("fa-icon");
    icon.size = 24;
    icon.setIcon("question");
    div.appendChild(icon);

    const span = document.createElement("span");
    span.textContent = getPhrase("wcf.global.country.noSelection");
    span.append(icon);
    div.appendChild(span);
  }

  dropdownMenu.appendChild(fragment);

  if (immutable) {
    dropdownToggle.classList.add("disabled");
    dropdownToggle.setAttribute("aria-disabled", "true");
  } else {
    initDropdownSimple(dropdownToggle);
  }

  _choosers.set(chooserId, {
    callback,
    dropdownMenu,
    dropdownToggle,
    element,
  });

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
    listItem = Array.from(chooser.dropdownMenu.children).find((element: Element) => {
      return (element as HTMLElement).dataset.countryCode === countryCode;
    }) as HTMLElement;

    if (listItem === undefined) {
      throw new Error(`Country list item for code '${countryCode}' not found.`);
    }
  }

  chooser.element.value = countryCode;
  triggerEvent(chooser.element, "change");

  chooser.dropdownToggle.innerHTML = listItem.children[0].innerHTML;

  const icon = document.createElement("fa-icon");
  icon.setIcon("caret-down", true);
  chooser.dropdownToggle.append(icon);

  _choosers.set(chooserId, chooser);

  // execute callback
  if (typeof chooser.callback === "function") {
    chooser.callback(listItem);
  }
}

/** EXPORT */

/**
 * Return thte chooser for an input field.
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

  let element = document.getElementById(chooserId) as SelectFieldOrHiddenInput;
  if (element === null) {
    element = document.createElement("input");
    element.type = "hidden";
    element.id = chooserId;
    element.name = chooserId;
    element.value = countryCode;
    container.appendChild(element);
  }

  initElement(chooserId, element, countryCode, countries, callback, allowEmptyValue, immutable);
}

type CallbackSelect = (listItem: HTMLElement) => void;
type ChooserId = string;
type SelectFieldOrHiddenInput = HTMLSelectElement | HTMLInputElement;

interface ChooserData {
  callback: CallbackSelect | undefined;
  dropdownMenu: HTMLUListElement;
  dropdownToggle: HTMLAnchorElement;
  element: SelectFieldOrHiddenInput;
}

interface Countries {
  [key: string]: CountryData;
}

interface CountryData {
  countryName: string;
  iconPath: string;
}
