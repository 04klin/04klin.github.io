import { geoDistance } from "d3-geo";
import {
  drawGlobe,
  globeRadius,
  globeSize,
  initialCenter,
  loadDetailedWorld,
  type Coordinates,
} from "../globe";

interface Pin {
  button: HTMLButtonElement;
  id: string;
  coordinates: Coordinates;
}

interface Cluster {
  pins: Pin[];
  point: [number, number];
}

type Point = [x: number, y: number];

interface Pinch {
  distance: number;
  midpoint: Point;
  zoom: number;
  offset: Point;
}

const maxZoom = 48;
const placeZoom = 14;
const zoomStep = 1.6;
const detailZoom = 8;

function measurePinch([a, b]: Point[]) {
  return {
    distance: Math.hypot(b[0] - a[0], b[1] - a[1]),
    midpoint: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as Point,
  };
}

export function setupGlobe() {
  const root = document.querySelector<HTMLElement>("[data-globe]");
  if (!root) return;

  const stage = root.querySelector<HTMLElement>("[data-globe-stage]")!;
  const preview = stage.querySelector<HTMLElement>(".pin-preview")!;
  const previewImage = preview.querySelector("img")!;
  const previewLabel = preview.querySelector("span")!;
  const randomPlace = root.querySelector<HTMLButtonElement>(
    "[data-random-place]",
  )!;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const grid = stage.querySelector("[data-globe-grid]")!;
  const ocean = stage.querySelector("[data-globe-ocean]")!;
  const land = stage.querySelector("[data-globe-land]")!;
  const countries = stage.querySelector("[data-globe-countries]")!;
  const subdivisions = stage.querySelector("[data-globe-subdivisions]")!;
  const controls = root.querySelector<HTMLElement>("[data-globe-controls]")!;
  const choices = root.querySelector<HTMLElement>("[data-globe-choices]")!;
  const regionButtons = [
    ...choices.querySelectorAll<HTMLButtonElement>("[data-region-choice]"),
  ];
  const regionLists = [
    ...choices.querySelectorAll<HTMLElement>("[data-region-places]"),
  ];
  const placeButtons = [
    ...choices.querySelectorAll<HTMLButtonElement>("[data-place-choice]"),
  ];
  const panels = [...root.querySelectorAll<HTMLElement>("[data-place-panel]")];
  const zoomIn = controls.querySelector<HTMLButtonElement>("[data-zoom-in]")!;
  const zoomOut = controls.querySelector<HTMLButtonElement>("[data-zoom-out]")!;
  const reset =
    controls.querySelector<HTMLButtonElement>("[data-globe-reset]")!;
  const pins: Pin[] = [
    ...stage.querySelectorAll<HTMLButtonElement>("[data-place-pin]"),
  ].map((button) => ({
    button,
    id: button.dataset.placePin!,
    coordinates: [
      Number(button.dataset.longitude),
      Number(button.dataset.latitude),
    ],
  }));
  const buttonsByPlace = new Map(
    placeButtons.map((button) => [button.dataset.placeChoice!, button]),
  );
  const pinActions = new Map<HTMLButtonElement, () => void>();

  let center: Coordinates = [...initialCenter];
  let offset: Point = [0, 0];
  let zoom = 1;
  let activeIds = new Set([pins[0].id]);
  let frame = 0;
  let detailRequested = false;
  const pointers = new Map<number, Point>();
  let pinch: Pinch | undefined;
  let gestureMoved = false;
  let wheelSettle: number | undefined;

  let flight: ((time: number) => void) | undefined;

  function flyTo(target: Coordinates, targetZoom: number, instant = false) {
    const start = center;
    const startZoom = zoom;
    const startOffset = offset;
    const longitude = ((target[0] - start[0] + 540) % 360) - 180;
    const distance = geoDistance(start, target);
    const duration = Math.min(
      1150,
      360 + distance * 360 + 110 * Math.abs(Math.log(targetZoom / zoom)),
    );
    // Keep short hops close and make room for both ends of longer trips.
    const overview = Math.max(1, Math.min(startZoom, targetZoom, 1 / distance));
    const began = performance.now();
    preview.hidden = true;

    flight = (time) => {
      const t = Math.min(1, Math.max(0, (time - began) / duration));
      if (instant || reducedMotion.matches || t === 1) {
        flight = undefined;
        center = target;
        offset = [0, 0];
        zoom = targetZoom;
        return;
      }

      const progress = t * t * (3 - 2 * t);
      center = [
        ((start[0] + longitude * progress + 540) % 360) - 180,
        start[1] + (target[1] - start[1]) * progress,
      ];
      const endZoom = t < 0.5 ? startZoom : targetZoom;
      const u = Math.abs(2 * t - 1);
      zoom = overview * (endZoom / overview) ** (u * u * (3 - 2 * u));
      const remaining = Math.min(
        1 - progress,
        (zoom - 1) / (startZoom - 1 || 1),
      );
      offset = [startOffset[0] * remaining, startOffset[1] * remaining];
      scheduleDraw();
    };
    scheduleDraw();
  }

  function draw(time = performance.now()) {
    frame = 0;
    flight?.(time);
    const showDetail =
      zoom >= detailZoom &&
      !flight &&
      !pointers.size &&
      wheelSettle === undefined;
    if (zoom >= detailZoom && !detailRequested) {
      detailRequested = true;
      // Keep projecting the lighter map during gestures.
      void loadDetailedWorld().then(scheduleDraw, () => {});
    }
    const view = drawGlobe(center, zoom, offset, showDetail);
    stage.toggleAttribute("data-zoomed", zoom > 1);
    grid.setAttribute("d", view.grid);
    ocean.setAttribute("d", view.ocean);
    land.setAttribute("d", view.land);
    countries.setAttribute("d", view.countries);
    subdivisions.setAttribute("d", view.subdivisions);

    // Combine pins that would overlap at the current scale and screen size.
    const separation = (40 * globeSize) / Math.max(1, stage.clientWidth);
    const clusters: Cluster[] = [];
    for (const pin of pins) {
      if (geoDistance(center, pin.coordinates) >= Math.PI / 2) continue;
      const point = view.projection(pin.coordinates);
      if (!point || point.some((value) => value < 0 || value > globeSize))
        continue;
      const near = clusters.find(
        ({ point: [x, y] }) =>
          Math.hypot(point[0] - x, point[1] - y) < separation,
      );
      if (near) near.pins.push(pin);
      else clusters.push({ pins: [pin], point });
    }

    const focused = document.activeElement;
    pinActions.clear();
    for (const { pins: members, point } of clusters) {
      const pin = members[0];
      const { button } = pin;
      const grouped = members.length > 1;
      button.style.left = `${(point[0] / globeSize) * 100}%`;
      button.style.top = `${(point[1] / globeSize) * 100}%`;
      const count = grouped ? String(members.length) : "";
      if (button.textContent !== count) button.textContent = count;
      button.setAttribute(
        "aria-label",
        grouped
          ? `Show photos from ${members.length} nearby places`
          : `Show photos from ${buttonsByPlace.get(pin.id)?.dataset.placeName}`,
      );
      button.classList.toggle(
        "is-selected",
        members.some(({ id }) => activeIds.has(id)),
      );
      pinActions.set(button, () => {
        if (grouped) {
          showPlaces(members.map(({ id }) => id));
          updatePlaceLink();
          if (zoom < maxZoom) {
            flyTo(pin.coordinates, Math.min(maxZoom, Math.max(zoom * 2.5, 7)));
          }
        } else {
          selectPlace(pin.id);
          updatePlaceLink(pin.id);
        }
      });
    }
    for (const { button } of pins) {
      button.hidden = !pinActions.has(button);
      if (button === focused && button.hidden)
        stage.focus({ preventScroll: true });
    }
    zoomIn.setAttribute("aria-disabled", String(zoom >= maxZoom));
    zoomOut.setAttribute("aria-disabled", String(zoom <= 1));
  }

  function scheduleDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function setZoom(
    next: number,
    anchor?: { start: Omit<Pinch, "distance">; midpoint: Point },
  ) {
    flight = undefined;
    preview.hidden = true;
    zoom = Math.min(maxZoom, Math.max(1, next));
    if (anchor) {
      const { start, midpoint } = anchor;
      const ratio = zoom / start.zoom;
      // The same projected point should stay under the midpoint as the fingers move.
      offset = [
        midpoint[0] - (start.midpoint[0] - start.offset[0]) * ratio,
        midpoint[1] - (start.midpoint[1] - start.offset[1]) * ratio,
      ];
    }
    const limit = globeRadius * (zoom - 1);
    const distance = Math.hypot(...offset);
    if (distance > limit) {
      offset = [(offset[0] * limit) / distance, (offset[1] * limit) / distance];
    }
    scheduleDraw();
  }

  function showPlaces(ids: string[]) {
    activeIds = new Set(ids);
    const region = buttonsByPlace
      .get(ids[0])
      ?.closest<HTMLElement>("[data-region-places]")?.dataset.regionPlaces;
    for (const button of regionButtons) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.regionChoice === region),
      );
    }
    for (const list of regionLists)
      list.hidden = list.dataset.regionPlaces !== region;
    for (const button of placeButtons) {
      button.setAttribute(
        "aria-pressed",
        String(activeIds.has(button.dataset.placeChoice!)),
      );
    }
    for (const panel of panels)
      panel.hidden = !activeIds.has(panel.dataset.placePanel!);
    scheduleDraw();
  }

  function selectPlace(id: string, instant = false) {
    showPlaces([id]);
    const pin = pins.find((entry) => entry.id === id);
    if (pin) flyTo(pin.coordinates, Math.max(zoom, placeZoom), instant);
  }

  function updatePlaceLink(id?: string) {
    const url = new URL(location.href);
    url.hash = id ? `place-${id}` : "";
    if (url.href !== location.href)
      history.replaceState(history.state, "", url);
  }

  function selectLinkedPlace(instant = false) {
    const id = location.hash.slice("#place-".length);
    if (!location.hash.startsWith("#place-") || !buttonsByPlace.has(id))
      return false;
    selectPlace(id, instant);
    return true;
  }

  function rotate(longitude: number, latitude: number) {
    flight = undefined;
    preview.hidden = true;
    center = [
      ((center[0] + longitude + 540) % 360) - 180,
      Math.min(85, Math.max(-85, center[1] + latitude)),
    ];
    scheduleDraw();
  }

  for (const arrow of choices.querySelectorAll<HTMLButtonElement>(
    "[data-step]",
  )) {
    arrow.addEventListener("click", () => {
      const current = placeButtons.findIndex((button) =>
        activeIds.has(button.dataset.placeChoice!),
      );
      const next =
        (current + Number(arrow.dataset.step) + placeButtons.length) %
        placeButtons.length;
      placeButtons[next].click();
    });
  }

  for (const button of regionButtons) {
    button.addEventListener("click", () => {
      const list = regionLists.find(
        (entry) => entry.dataset.regionPlaces === button.dataset.regionChoice,
      )!;
      const firstPlace = list.querySelector<HTMLElement>(
        "[data-place-choice]",
      )!;
      showPlaces([firstPlace.dataset.placeChoice!]);
      updatePlaceLink(firstPlace.dataset.placeChoice);
      flyTo(
        [Number(button.dataset.longitude), Number(button.dataset.latitude)],
        Number(button.dataset.zoom),
      );
    });
  }

  for (const button of placeButtons) {
    button.addEventListener("click", () => {
      const id = button.dataset.placeChoice!;
      selectPlace(id);
      updatePlaceLink(id);
    });
  }
  randomPlace.hidden = false;
  randomPlace.addEventListener("click", () => {
    const others = placeButtons.filter(
      (button) => !activeIds.has(button.dataset.placeChoice!),
    );
    others[Math.floor(Math.random() * others.length)]?.click();
  });

  for (const { button, id } of pins) {
    function showPreview() {
      if (flight || pointers.size || wheelSettle !== undefined || button.hidden)
        return;
      const photo = panels
        .find((panel) => panel.dataset.placePanel === id)!
        .querySelector("img")!;
      previewImage.srcset = photo.srcset;
      previewImage.sizes = "100px";
      previewImage.src = photo.src;
      const name = buttonsByPlace.get(id)!.dataset.placeName;
      previewLabel.textContent = button.textContent
        ? name + " +" + (Number(button.textContent) - 1)
        : name!;
      preview.style.left = `clamp(70px, ${button.style.left}, 100% - 70px)`;
      preview.style.top = button.style.top;
      preview.classList.toggle("below", button.offsetTop < 135);
      preview.hidden = false;
    }
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse") showPreview();
    });
    button.addEventListener("focus", () => {
      if (button.matches(":focus-visible")) showPreview();
    });
    button.addEventListener("pointerleave", () => (preview.hidden = true));
    button.addEventListener("blur", () => (preview.hidden = true));
    button.addEventListener("click", () => pinActions.get(button)?.());
  }
  zoomIn.addEventListener("click", () => setZoom(zoom * zoomStep));
  zoomOut.addEventListener("click", () => setZoom(zoom / zoomStep));
  reset.addEventListener("click", () => {
    flyTo(initialCenter, 1);
    showPlaces([pins[0].id]);
    updatePlaceLink();
  });

  stage.addEventListener("keydown", (event) => {
    if (
      event.target !== stage ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const step = 14 / zoom;
    switch (event.key) {
      case "ArrowLeft":
        rotate(-step, 0);
        break;
      case "ArrowRight":
        rotate(step, 0);
        break;
      case "ArrowUp":
        rotate(0, step);
        break;
      case "ArrowDown":
        rotate(0, -step);
        break;
      case "+":
      case "=":
        setZoom(zoom * zoomStep);
        break;
      case "-":
        setZoom(zoom / zoomStep);
        break;
      default:
        return;
    }
    event.preventDefault();
  });

  function pointerPosition(event: MouseEvent): Point {
    const bounds = stage.getBoundingClientRect();
    const units = globeSize / bounds.width;
    return [
      (event.clientX - bounds.left) * units - globeSize / 2,
      (event.clientY - bounds.top) * units - globeSize / 2,
    ];
  }

  stage.addEventListener(
    "wheel",
    (event) => {
      // Desktop trackpads report pinch as a wheel event with Ctrl set.
      if (pointers.size || !event.cancelable || !event.deltaY) return;
      if (
        !event.ctrlKey &&
        ((zoom <= 1 && event.deltaY > 0) ||
          (zoom >= maxZoom && event.deltaY < 0))
      )
        return;
      event.preventDefault();
      const unit =
        event.deltaMode === 1
          ? 16
          : event.deltaMode === 2
            ? stage.clientHeight
            : 1;
      const amount = Math.max(-100, Math.min(100, event.deltaY * unit));
      const midpoint = pointerPosition(event);
      clearTimeout(wheelSettle);
      wheelSettle = window.setTimeout(() => {
        wheelSettle = undefined;
        scheduleDraw();
      }, 120);
      setZoom(zoom * Math.exp(-amount / (event.ctrlKey ? 120 : 420)), {
        start: { midpoint, zoom, offset },
        midpoint,
      });
    },
    { passive: false },
  );

  stage.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) gestureMoved = false;
    const button = (event.target as Element).closest("button");
    flight = undefined;
    preview.hidden = true;
    pointers.set(event.pointerId, pointerPosition(event));
    (button ?? stage).setPointerCapture(event.pointerId);

    if (pointers.size === 2) {
      pinch = { ...measurePinch([...pointers.values()]), zoom, offset };
      gestureMoved = true;
      stage.dataset.dragging = "";
      for (const id of pointers.keys()) stage.setPointerCapture(id);
    }
  });

  stage.addEventListener("pointermove", (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next = pointerPosition(event);
    const dx = next[0] - previous[0];
    const dy = next[1] - previous[1];
    if (!gestureMoved && Math.hypot(dx, dy) < 7) return;
    pointers.set(event.pointerId, next);

    if (pinch) {
      const { distance, midpoint } = measurePinch([...pointers.values()]);
      if (pinch.distance > 0) {
        setZoom((pinch.zoom * distance) / pinch.distance, {
          start: pinch,
          midpoint,
        });
      }
    } else {
      if (!gestureMoved) {
        gestureMoved = true;
        stage.dataset.dragging = "";
        stage.setPointerCapture(event.pointerId);
      }
      const degreesPerUnit = 72 / (globeRadius * zoom);
      rotate(-dx * degreesPerUnit, dy * degreesPerUnit);
    }
  });

  function finishPointer(event: PointerEvent) {
    if (!pointers.delete(event.pointerId)) return;
    pinch = undefined;
    if (!pointers.size) {
      delete stage.dataset.dragging;
      scheduleDraw();
    }
  }

  stage.addEventListener("pointerup", finishPointer);
  stage.addEventListener("pointercancel", finishPointer);
  stage.addEventListener("lostpointercapture", (event) => {
    if (!stage.hasPointerCapture(event.pointerId)) finishPointer(event);
  });

  stage.addEventListener(
    "click",
    (event) => {
      if (gestureMoved && event.detail > 0) event.stopPropagation();
    },
    true,
  );

  stage.tabIndex = 0;
  stage.setAttribute("aria-describedby", "globe-keys");
  stage.dataset.interactive = "";
  controls.hidden = false;
  choices.hidden = false;
  if (!selectLinkedPlace(true)) showPlaces([pins[0].id]);
  window.addEventListener("hashchange", () => selectLinkedPlace());
  new ResizeObserver(scheduleDraw).observe(stage);
  draw();
}
